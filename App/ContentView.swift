import SwiftUI

struct ContentView: View {
    var body: some View {
        NavigationStack {
            VStack(spacing: 16) {
                Image(systemName: "checkerboard.rectangle")
                    .imageScale(.large)
                    .font(.system(size: 48))
                Text("Hello, Checkmate!")
                    .font(.title2)
                Text("Your SwiftUI app is ready to go.")
                    .foregroundStyle(.secondary)
            }
            .padding()
            .navigationTitle("Home")
        }
    }
}

#Preview {
    ContentView()
}

