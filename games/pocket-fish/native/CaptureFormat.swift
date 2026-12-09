import AVFoundation

/// Camera presets can pick a 30 Hz format even when the device also advertises 60 Hz.
func configureTrackingFormat(on camera: AVCaptureDevice) {
    guard (try? camera.lockForConfiguration()) != nil else { return }
    defer { camera.unlockForConfiguration() }

    func supports60(_ format: AVCaptureDevice.Format) -> Bool {
        format.videoSupportedFrameRateRanges.contains { $0.minFrameRate <= 60 && $0.maxFrameRate >= 60 }
    }
    if !supports60(camera.activeFormat) {
        let candidates = camera.formats.filter {
            let size = CMVideoFormatDescriptionGetDimensions($0.formatDescription)
            return size.width >= 640 && size.height >= 480 && supports60($0)
        }
        // Favor a 720p feed for sufficient eye detail at a low Vision processing cost.
        func cost(_ format: AVCaptureDevice.Format) -> Int {
            let size = CMVideoFormatDescriptionGetDimensions(format.formatDescription)
            return abs(Int(size.width) * Int(size.height) - 1280 * 720)
        }
        if let best = candidates.min(by: { cost($0) < cost($1) }) { camera.activeFormat = best }
    }
    if supports60(camera.activeFormat) {
        camera.activeVideoMinFrameDuration = CMTime(value: 1, timescale: 60)
        camera.activeVideoMaxFrameDuration = CMTime(value: 1, timescale: 60)
    }
    #if os(iOS)
    if camera.activeFormat.videoFieldOfView > 80 {
        camera.videoZoomFactor = max(camera.minAvailableVideoZoomFactor,
                                     min(1.65, camera.maxAvailableVideoZoomFactor, camera.activeFormat.videoMaxZoomFactor))
    }
    #endif
}
