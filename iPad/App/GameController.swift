import UIKit
import WebKit
import LocalAuthentication
import AVFoundation

final class GameController: UIViewController, WKNavigationDelegate, WKScriptMessageHandler {
    private enum ActiveGame: String {
        case launcher
        case park
        case bistro
        case fish
        case digger

        var resourceName: String {
            switch self {
            case .launcher: return "Launcher"
            case .park: return "Park"
            case .bistro: return "Bistro"
            case .fish: return "Fish"
            case .digger: return "Digger"
            }
        }

        // Stable isolated HTTPS origins keep each game's localStorage / IndexedDB intact across updates.
        var pageURL: URL {
            switch self {
            case .launcher: return URL(string: "https://gamehub.invalid/")!
            case .park: return URL(string: "https://pupclaw.invalid/")!
            case .bistro: return URL(string: "https://blueybistro.invalid/")!
            case .fish: return URL(string: "https://pocketfish.invalid/")!
            case .digger: return URL(string: "https://littledigger.invalid/")!
            }
        }

        var backgroundColor: UIColor {
            switch self {
            case .launcher, .bistro: return UIColor(red: 1, green: 0.973, blue: 0.918, alpha: 1)
            case .park: return UIColor(red: 1, green: 0.96, blue: 0.87, alpha: 1)
            case .fish: return UIColor(red: 0.02, green: 0.16, blue: 0.18, alpha: 1)
            case .digger: return UIColor(red: 0.96, green: 0.95, blue: 0.89, alpha: 1)
            }
        }
    }

    private var currentGame: ActiveGame = .launcher
    private var web: WKWebView!
    private var homeButton: UIButton!
    private var playing = false
    private var foreground = false
    private var parentAuth: LAContext?

    private var cameraWanted = false
    private var requestingCamera = false
    private var capture: FaceCapture?
    private var captureOrientation: AVCaptureVideoOrientation?
    private var deliveringSample = false

    override var prefersStatusBarHidden: Bool { true }
    override var prefersHomeIndicatorAutoHidden: Bool { true }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = ActiveGame.launcher.backgroundColor
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .default()
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        do {
            let script = try bundledText("Bridge", "js")
            config.userContentController.addUserScript(WKUserScript(
                source: "const parkHasFrontCamera = \(FaceCapture.frontCamera != nil);\n" + script,
                injectionTime: .atDocumentStart,
                forMainFrameOnly: true
            ))
        } catch {
            showFailure()
            return
        }
        let weakSelf = WeakHandler(self)
        config.userContentController.add(weakSelf, name: "hub")
        config.userContentController.add(weakSelf, name: "park")
        config.userContentController.add(weakSelf, name: "fish")

        web = WKWebView(frame: .zero, configuration: config)
        web.navigationDelegate = self
        web.allowsLinkPreview = false
        web.isMultipleTouchEnabled = true
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.scrollView.bounces = false
        web.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(web)
        let safe = view.safeAreaLayoutGuide
        NSLayoutConstraint.activate([
            web.leadingAnchor.constraint(equalTo: safe.leadingAnchor),
            web.trailingAnchor.constraint(equalTo: safe.trailingAnchor),
            web.topAnchor.constraint(equalTo: safe.topAnchor),
            web.bottomAnchor.constraint(equalTo: view.keyboardLayoutGuide.topAnchor)
        ])

        setupFloatingHomeButton()
        try? AVAudioSession.sharedInstance().setCategory(.playback, mode: .default, options: [.mixWithOthers])
        try? AVAudioSession.sharedInstance().setActive(true)
        loadGame(.launcher)
    }

    private func setupFloatingHomeButton() {
        let btn = UIButton(type: .system)
        btn.setTitle("🏠 换游戏", for: .normal)
        btn.titleLabel?.font = UIFont.systemFont(ofSize: 13, weight: .heavy)
        btn.setTitleColor(UIColor(red: 0.29, green: 0.216, blue: 0.157, alpha: 1), for: .normal)
        btn.backgroundColor = UIColor(red: 1, green: 0.973, blue: 0.918, alpha: 0.92)
        btn.layer.cornerRadius = 18
        btn.layer.borderWidth = 2.5
        btn.layer.borderColor = UIColor(red: 0.29, green: 0.216, blue: 0.157, alpha: 0.85).cgColor
        btn.layer.shadowColor = UIColor.black.cgColor
        btn.layer.shadowOpacity = 0.2
        btn.layer.shadowOffset = CGSize(width: 0, height: 3)
        btn.layer.shadowRadius = 4
        btn.frame = CGRect(x: 10, y: 120, width: 92, height: 36)
        btn.isHidden = true
        btn.addTarget(self, action: #selector(handleReturnToLauncher), for: .touchUpInside)

        let pan = UIPanGestureRecognizer(target: self, action: #selector(handleDragHomeButton(_:)))
        btn.addGestureRecognizer(pan)

        view.addSubview(btn)
        homeButton = btn
    }

    @objc private func handleDragHomeButton(_ gesture: UIPanGestureRecognizer) {
        guard let btn = gesture.view else { return }
        let translation = gesture.translation(in: view)
        let bounds = view.safeAreaLayoutGuide.layoutFrame
        let newX = max(bounds.minX + 6, min(bounds.maxX - btn.bounds.width - 6, btn.frame.origin.x + translation.x))
        let newY = max(bounds.minY + 6, min(bounds.maxY - btn.bounds.height - 6, btn.frame.origin.y + translation.y))
        btn.frame.origin = CGPoint(x: newX, y: newY)
        gesture.setTranslation(.zero, in: view)
    }

    @objc private func handleReturnToLauncher() {
        loadGame(.launcher)
    }

    private func positionHomeButtonSafely() {
        guard let btn = homeButton else { return }
        let bounds = view.safeAreaLayoutGuide.layoutFrame
        guard bounds.width > 100 && bounds.height > 100 else { return }
        let x = max(bounds.minX + 8, min(bounds.maxX - btn.bounds.width - 8, btn.frame.origin.x))
        let y = max(bounds.minY + 64, min(bounds.maxY - btn.bounds.height - 64, btn.frame.origin.y))
        btn.frame.origin = CGPoint(x: x, y: y)
    }

    private func bundledText(_ name: String, _ ext: String) throws -> String {
        guard let url = Bundle.main.url(forResource: name, withExtension: ext) else {
            throw CocoaError(.fileNoSuchFile)
        }
        return try String(contentsOf: url, encoding: .utf8)
    }

    private func loadGame(_ game: ActiveGame) {
        cameraWanted = false
        stopCamera()
        playing = (game != .launcher && game != .park)
        currentGame = game
        view.backgroundColor = game.backgroundColor
        web.backgroundColor = game.backgroundColor
        homeButton.isHidden = (game == .launcher)
        positionHomeButtonSafely()
        updateDisplay()

        do {
            let html = try bundledText(game.resourceName, "html")
            web.loadSimulatedRequest(URLRequest(url: game.pageURL), responseHTML: html)
        } catch {
            showFailure()
        }
    }

    private func showFailure() {
        let label = UILabel()
        label.text = "游戏资源读取失败，请重新构建并安装。"
        label.textAlignment = .center
        label.frame = view.bounds
        label.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        view.addSubview(label)
    }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        let isMain = action.targetFrame?.isMainFrame == true
        let local = isMain && action.request.url == currentGame.pageURL
        decisionHandler(local && action.navigationType == .other ? .allow : .cancel)
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        lockParentSettings()
        cameraWanted = false
        stopCamera()
        playing = false
        updateDisplay()
        loadGame(currentGame)
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame,
              message.frameInfo.securityOrigin.protocol == "https",
              let body = message.body as? [String: Any] else { return }

        if message.name == "hub",
           message.frameInfo.securityOrigin.host == ActiveGame.launcher.pageURL.host {
            if body["action"] as? String == "launch",
               let raw = body["game"] as? String,
               let target = ActiveGame(rawValue: raw), target != .launcher {
                loadGame(target)
            }
            return
        }

        if message.name == "park",
           message.frameInfo.securityOrigin.host == ActiveGame.park.pageURL.host {
            switch body["action"] as? String {
            case "game":
                playing = body["active"] as? Bool == true
                updateDisplay()
            case "camera":
                cameraWanted = body["enabled"] as? Bool == true
                updateCamera()
            case "parent":
                if let ticket = body["ticket"] as? Int, ticket > 0 { authenticate(ticket) }
            default: break
            }
            return
        }

        if message.name == "fish",
           message.frameInfo.securityOrigin.host == ActiveGame.fish.pageURL.host {
            if body["action"] as? String == "camera" {
                cameraWanted = body["enabled"] as? Bool == true
                updateCamera()
            }
        }
    }

    private func authenticate(_ ticket: Int) {
        let context = LAContext()
        guard foreground, parentAuth == nil,
              context.canEvaluatePolicy(.deviceOwnerAuthentication, error: nil) else {
            parentResult(ticket, false)
            return
        }
        parentAuth = context
        context.evaluatePolicy(.deviceOwnerAuthentication,
                               localizedReason: "验证本机锁屏身份以重设家长 PIN") { [weak self] ok, _ in
            DispatchQueue.main.async {
                guard let self, self.parentAuth === context else { return }
                self.parentAuth = nil
                self.parentResult(ticket, ok)
            }
        }
    }

    private func parentResult(_ ticket: Int, _ ok: Bool) {
        web?.evaluateJavaScript("window.ParkParent?.confirmed(\(ticket),\(ok ? "true" : "false"))")
    }

    func lockParentSettings() {
        parentAuth?.invalidate()
        parentAuth = nil
        web?.evaluateJavaScript("document.querySelector('#parent-settings[open]')?.close()")
    }

    func setForeground(_ active: Bool) {
        foreground = active
        updateCamera()
        updateDisplay()
        if currentGame == .park {
            web?.evaluateJavaScript("window.BudSound?.setForeground(\(active ? "true" : "false"))")
        }
    }

    override func viewDidLayoutSubviews() {
        super.viewDidLayoutSubviews()
        positionHomeButtonSafely()
        if capture != nil { updateCamera() }
    }

    private func stopCamera() {
        let old = capture
        capture = nil
        captureOrientation = nil
        deliveringSample = false
        old?.stop()
    }

    private func cameraBridgeObjectName() -> String? {
        switch currentGame {
        case .park: return "BudCamera"
        case .fish: return "FishCamera"
        default: return nil
        }
    }

    private func updateCamera() {
        guard cameraWanted, foreground, cameraBridgeObjectName() != nil else { stopCamera(); return }
        switch AVCaptureDevice.authorizationStatus(for: .video) {
        case .authorized:
            let direction: AVCaptureVideoOrientation = view.window?.windowScene?.interfaceOrientation == .landscapeLeft ? .landscapeLeft : .landscapeRight
            if captureOrientation == direction { return }
            stopCamera()
            let camera = FaceCapture { [weak self] source, event in self?.cameraEvent(source, event) }
            capture = camera
            captureOrientation = direction
            camera.start(orientation: direction)
        case .notDetermined:
            guard !requestingCamera else { return }
            requestingCamera = true
            AVCaptureDevice.requestAccess(for: .video) { [weak self] _ in
                DispatchQueue.main.async {
                    self?.requestingCamera = false
                    self?.updateCamera()
                }
            }
        default:
            cameraWanted = false
            stopCamera()
            if let obj = cameraBridgeObjectName() {
                web?.evaluateJavaScript("window.\(obj)?.state('denied')")
            }
        }
    }

    private func cameraEvent(_ source: FaceCapture, _ event: FaceCapture.Event) {
        guard source === capture, foreground, cameraWanted, let obj = cameraBridgeObjectName() else { return }
        switch event {
        case .started:
            web.evaluateJavaScript("window.\(obj)?.state('starting')")
        case .unavailable:
            cameraWanted = false
            stopCamera()
            web.evaluateJavaScript("window.\(obj)?.state('unavailable')")
        case let .face(x, y, span, orientation, at):
            guard !deliveringSample, ProcessInfo.processInfo.systemUptime - at < 0.18 else { return }
            deliveringSample = true
            web.evaluateJavaScript("window.\(obj)?.sample(\(x),\(y),\(span),\(orientation),\(at * 1000))") { [weak self] _, _ in
                if self?.capture === source { self?.deliveringSample = false }
            }
        }
    }

    private func updateDisplay() {
        UIApplication.shared.isIdleTimerDisabled = playing && foreground
    }
}

private final class WeakHandler: NSObject, WKScriptMessageHandler {
    private weak var target: GameController?
    init(_ target: GameController) { self.target = target }
    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        target?.userContentController(controller, didReceive: message)
    }
}
