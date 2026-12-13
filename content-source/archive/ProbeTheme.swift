import SwiftUI

// MARK: - Cursor / EOS design tokens (`docs/DESIGN.md`)

/// Engineer OS tokens aligned with Cursor marketing / product design.
enum EOSDesign {
    static let primary = Color(red: 245 / 255, green: 78 / 255, blue: 0 / 255)
    static let primaryActive = Color(red: 208 / 255, green: 66 / 255, blue: 0 / 255)

    static let ink = Color(red: 38 / 255, green: 37 / 255, blue: 30 / 255)
    static let body = Color(red: 90 / 255, green: 88 / 255, blue: 82 / 255)
    static let muted = Color(red: 128 / 255, green: 125 / 255, blue: 114 / 255)
    static let mutedSoft = Color(red: 160 / 255, green: 156 / 255, blue: 146 / 255)

    static let hairline = Color(red: 230 / 255, green: 229 / 255, blue: 224 / 255)
    static let hairlineSoft = Color(red: 239 / 255, green: 238 / 255, blue: 232 / 255)
    static let hairlineStrong = Color(red: 207 / 255, green: 205 / 255, blue: 196 / 255)

    static let canvas = Color(red: 247 / 255, green: 247 / 255, blue: 244 / 255)
    static let canvasSoft = Color(red: 250 / 255, green: 250 / 255, blue: 247 / 255)
    static let surfaceCard = Color.white
    static let surfaceStrong = Color(red: 230 / 255, green: 229 / 255, blue: 224 / 255)
    static let onPrimary = Color.white

    static let timelineThinking = Color(red: 223 / 255, green: 168 / 255, blue: 143 / 255)
    static let timelineGrep = Color(red: 159 / 255, green: 201 / 255, blue: 162 / 255)
    static let timelineRead = Color(red: 159 / 255, green: 187 / 255, blue: 224 / 255)
    static let timelineEdit = Color(red: 192 / 255, green: 168 / 255, blue: 221 / 255)
    static let timelineDone = Color(red: 192 / 255, green: 133 / 255, blue: 50 / 255)

    static let semanticSuccess = Color(red: 31 / 255, green: 138 / 255, blue: 101 / 255)
    static let semanticError = Color(red: 207 / 255, green: 45 / 255, blue: 86 / 255)

    static let timelinePastels: [Color] = [
        timelineThinking, timelineGrep, timelineRead, timelineEdit, timelineDone,
    ]

    enum Space {
        static let xxs: CGFloat = 4
        static let xs: CGFloat = 8
        static let sm: CGFloat = 12
        static let base: CGFloat = 16
        static let md: CGFloat = 20
        static let lg: CGFloat = 24
        static let xl: CGFloat = 32
    }

    enum Radius {
        static let xs: CGFloat = 4
        static let sm: CGFloat = 6
        static let md: CGFloat = 8
        static let lg: CGFloat = 12
        static let xl: CGFloat = 16
        static let pill: CGFloat = 9_999
    }
}

typealias CursorTheme = EOSDesign

struct EOSHairlineCard: ViewModifier {
    var fill: Color = EOSDesign.surfaceCard

    func body(content: Content) -> some View {
        content
            .background(
                RoundedRectangle(cornerRadius: EOSDesign.Radius.lg, style: .continuous)
                    .fill(fill)
            )
            .overlay(
                RoundedRectangle(cornerRadius: EOSDesign.Radius.lg, style: .continuous)
                    .stroke(EOSDesign.hairline, lineWidth: 1)
            )
    }
}

extension View {
    func eosHairlineCard(fill: Color = EOSDesign.surfaceCard) -> some View {
        modifier(EOSHairlineCard(fill: fill))
    }
}

// MARK: - Legacy aliases

/// Legacy `ProbeTheme` names map to Cursor / EOS tokens so existing screens pick up the redesign.
enum ProbeTheme {
    static let ink = EOSDesign.ink
    static let inkSoft = EOSDesign.body
    static let muted = EOSDesign.muted
    static let cream = EOSDesign.canvas
    static let mist = EOSDesign.canvasSoft

    static let accent = EOSDesign.primary

    static let teal = EOSDesign.ink
    static let tealDeep = EOSDesign.ink

    static let amber = EOSDesign.timelineDone
    static let correct = EOSDesign.semanticSuccess
    static let wrong = EOSDesign.semanticError

    static var atmosphere: LinearGradient {
        LinearGradient(colors: [EOSDesign.canvas, EOSDesign.canvas], startPoint: .top, endPoint: .bottom)
    }

    static var heroWash: LinearGradient {
        LinearGradient(
            colors: [EOSDesign.canvasSoft.opacity(0.6), EOSDesign.canvas.opacity(0)],
            startPoint: .topLeading,
            endPoint: .bottomTrailing
        )
    }
}

enum ProbeType {
    static let brand = Font.system(size: 34, weight: .regular)
    static let brandCompact = Font.system(size: 28, weight: .regular)
    static let title = Font.system(size: 22, weight: .regular)
    static let headline = Font.system(size: 18, weight: .semibold)
    static let body = Font.system(size: 16, weight: .regular)
    static let callout = Font.system(size: 15, weight: .regular)
    static let caption = Font.system(size: 13, weight: .regular)
    static let button = Font.system(size: 14, weight: .medium)
    static let mono = Font.system(size: 13, weight: .regular, design: .monospaced)
}

struct AtmosphereBackground: View {
    var body: some View {
        EOSDesign.canvas.ignoresSafeArea()
    }
}

struct ProbePrimaryButtonStyle: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(ProbeType.button)
            .foregroundStyle(EOSDesign.onPrimary)
            .frame(maxWidth: .infinity)
            .padding(.vertical, 12)
            .background(
                RoundedRectangle(cornerRadius: EOSDesign.Radius.md, style: .continuous)
                    .fill(configuration.isPressed ? EOSDesign.primaryActive : EOSDesign.primary)
            )
            .animation(.easeOut(duration: 0.12), value: configuration.isPressed)
    }
}

struct ProbeSecondaryButtonStyle: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(ProbeType.button)
            .foregroundStyle(ProbeTheme.ink)
            .frame(maxWidth: .infinity)
            .padding(.vertical, 11)
            .background(
                RoundedRectangle(cornerRadius: EOSDesign.Radius.md, style: .continuous)
                    .fill(EOSDesign.surfaceCard)
            )
            .overlay(
                RoundedRectangle(cornerRadius: EOSDesign.Radius.md, style: .continuous)
                    .stroke(EOSDesign.hairlineStrong, lineWidth: 1)
            )
            .opacity(configuration.isPressed ? 0.88 : 1)
    }
}