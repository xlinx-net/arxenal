// Written by Scripts/generate.py from the catalogue. Change that and run it again, never this file.

/// Which catalogue this kit is made from. An app that tells others what it can draw reads both here and never writes them down itself: copied by hand they are wrong after the next round.
public enum ArxCatalogue {
    /// The round of the catalogue.
    public static let version = 18

    /// How many items a list may have to be shown as this component, or how many options a choice: ``ShownAs/table`` says which of the two it is for, as its `kind`. A `list` shows a window of a longer one, and all others are only for one that
    /// fits as a whole. Whether the names of a choice fit says `fits` of the component, such as ``ArxSegmented/fits(_:width:skin:metrics:)``.
    public enum Most {
        /// Of segmented.
        public static let segmented = 7
        /// Of radio.
        public static let radio = 256
        /// Of breadcrumb.
        public static let breadcrumb = 8
        /// Of log view.
        public static let logView = 101
        /// Of tabs.
        public static let tabs = 256
        /// Of list.
        public static let list = 101
        /// Of wheel.
        public static let wheel = 256
        /// Of radial.
        public static let radial = 8
        /// Of bottom bar.
        public static let bottomBar = 7
        /// Of swatches.
        public static let swatches = 24
        /// Of card hand.
        public static let cardHand = 20
    }
    /// The same by the names that the catalogue has.
    public static let most: [String: Int] = ["segmented": Most.segmented, "radio": Most.radio, "breadcrumb": Most.breadcrumb, "log_view": Most.logView, "tabs": Most.tabs, "list": Most.list, "wheel": Most.wheel, "radial": Most.radial, "bottom_bar": Most.bottomBar, "swatches": Most.swatches, "card_hand": Most.cardHand]

    /// Of the components for a choice those that can show that none is chosen, or that nobody knows which, and since which round. One that isn't in here always shows something as chosen, so it is only for a choice of which one is.
    public static let none: [String: Int] = ["segmented": 4, "radio": 4, "tabs": 4, "bottom_bar": 5]
}
