import CoreHaptics
import GameController
import WebKit

/// Convert the native extended profile to W3C numbering to share the web game's mapping.
final class ControllerInput {
    private weak var web: WKWebView?
    private var selected: GCController?
    private var observers: [NSObjectProtocol] = []
    private var engines: [GCHapticsLocality: CHHapticEngine] = [:]
    private var active = false

    init() {
        for name in [Notification.Name.GCControllerDidConnect, .GCControllerDidDisconnect] {
            observers.append(NotificationCenter.default.addObserver(forName: name, object: nil, queue: .main) { [weak self] _ in
                self?.selectController()
            })
        }
    }

    deinit { observers.forEach(NotificationCenter.default.removeObserver) }

    func attach(to view: WKWebView) {
        web = view
        publish()
    }

    func setActive(_ active: Bool) {
        self.active = active
        selectController()
    }

    private func selectController() {
        let next = active ? GCController.controllers().first { $0.extendedGamepad != nil } : nil
        guard next !== selected else { return }
        selected?.extendedGamepad?.valueChangedHandler = nil
        engines.values.forEach { $0.stop(completionHandler: nil) }
        engines.removeAll()
        selected = next
        next?.handlerQueue = .main
        next?.extendedGamepad?.valueChangedHandler = { [weak self] _, _ in self?.publish() }
        publish()
    }

    private func publish() {
        guard let controller = selected, let pad = controller.extendedGamepad else {
            web?.evaluateJavaScript("window.FishNative?.updateController(null)")
            return
        }
        let buttons: [GCControllerButtonInput?] = [
            pad.buttonA, pad.buttonB, pad.buttonX, pad.buttonY,
            pad.leftShoulder, pad.rightShoulder, pad.leftTrigger, pad.rightTrigger,
            pad.buttonOptions, pad.buttonMenu, pad.leftThumbstickButton, pad.rightThumbstickButton,
            pad.dpad.up, pad.dpad.down, pad.dpad.left, pad.dpad.right
        ]
        let axes = [pad.leftThumbstick.xAxis.value, -pad.leftThumbstick.yAxis.value,
                    pad.rightThumbstick.xAxis.value, -pad.rightThumbstick.yAxis.value]
        let snapshot: [String: Any] = ["id": controller.vendorName ?? "Game Controller", "axes": axes,
                                       "buttons": buttons.map { $0?.value ?? 0 }, "haptics": controller.haptics != nil]
        web?.callAsyncJavaScript("window.FishNative?.updateController(s)", arguments: ["s": snapshot],
                                 in: nil, in: .page, completionHandler: nil)
    }

    func rumble(duration: Double, weak: Double, strong: Double) {
        guard let haptics = selected?.haptics, active else { return }
        let seconds = min(max(duration / 1000, 0.008), 2.0)
        if haptics.supportedLocalities.isSuperset(of: [.leftHandle, .rightHandle]) {
            play(.leftHandle, strong, sharpness: 0.16, duration: seconds, on: haptics)
            play(.rightHandle, weak, sharpness: 0.88, duration: seconds, on: haptics)
        } else {
            play(.default, max(strong, weak), sharpness: 0.5, duration: seconds, on: haptics)
        }
    }

    private func play(_ locality: GCHapticsLocality, _ strength: Double, sharpness: Float,
                      duration: TimeInterval, on device: GCDeviceHaptics) {
        guard strength > 0 else { return }
        guard let engine = engines[locality] ?? device.createEngine(withLocality: locality) else { return }
        engines[locality] = engine
        let parameters = [CHHapticEventParameter(parameterID: .hapticIntensity, value: Float(min(strength, 1))),
                          CHHapticEventParameter(parameterID: .hapticSharpness, value: sharpness)]
        do {
            try engine.start()
            let event = CHHapticEvent(eventType: .hapticContinuous, parameters: parameters, relativeTime: 0, duration: duration)
            let pattern = try CHHapticPattern(events: [event], parameters: [])
            try engine.makePlayer(with: pattern).start(atTime: CHHapticTimeImmediate)
        } catch {
            engines.removeValue(forKey: locality)
        }
    }
}
