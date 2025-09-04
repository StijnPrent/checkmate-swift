# Checkmate (iOS)

A minimal SwiftUI iOS app scaffold set up to work well with XcodeGen. This repo includes sources, resources, tests, and a `project.yml` you can use to generate an Xcode project.

## Requirements
- macOS with Xcode 14+ installed (for building/running on iOS)
- Optional: XcodeGen (`brew install xcodegen`) to generate the Xcode project

## Generate the Xcode Project
```bash
xcodegen generate
open Checkmate.xcodeproj
```

## Structure
- `App/`: Swift sources for the main app (SwiftUI by default)
- `Resources/`: `Info.plist`, asset catalogs, and other resources
- `Tests/CheckmateTests/`: Unit tests
- `project.yml`: XcodeGen project definition

## Bundle Identifier
Update the bundle identifier in `project.yml` under `PRODUCT_BUNDLE_IDENTIFIER` before shipping.

## iOS Deployment Target
Configured to iOS 16.0 in `project.yml`. Adjust as needed.

## Next Steps
- Add assets to `Resources/Assets.xcassets`
- Add features and views under `App/`
- Add unit tests in `Tests/CheckmateTests/`

