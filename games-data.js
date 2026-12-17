// status: "playable"  = original mini-game built into this site (opens play.html)
//         "launched"  = real game that is already out (button opens its Steam page)
//         "upcoming"  = real game not out yet (needs releaseDate)
// Dates and links checked on 17 Dec 2026. Confirm dates again before you submit.
// Rewrite every "description" in YOUR OWN words.
const GAMES = [
    // ---------- Play here (original) ----------
    {
        id: "neon-serpent", gameKey: "snake", status: "playable", title: "Neon Serpent",
        studio: "PixelPulse Originals", genre: "Arcade", platform: "Play in your browser",
        hue: 165, play: "play.html?game=snake",
        description: "Eat glowing pixels, grow longer, and never touch your own tail."
    },

    {
        id: "meteor-dodge", gameKey: "dodge", status: "playable", title: "Meteor Dodge",
        studio: "PixelPulse Originals", genre: "Arcade", platform: "Play in your browser",
        hue: 15, play: "play.html?game=dodge",
        description: "Slide through a rain of meteors that gets faster every second."
    },

    {
        id: "memory-flip", gameKey: "memory", status: "playable", title: "Memory Flip",
        studio: "PixelPulse Originals", genre: "Puzzle", platform: "Play in your browser",
        hue: 290, play: "play.html?game=memory",
        description: "Find all 8 matching pairs in as few moves as you can."
    },

    // ---------- Already launched (free on Steam, trending now) ----------
    {
        id: "counter-strike-2", status: "launched", title: "Counter-Strike 2",
        studio: "Valve", genre: "Shooter", platform: "PC (Steam) · Free to play",
        hue: 38, url: "https://store.steampowered.com/app/730/",
        description: "The long-running tactical team shooter, still topping Steam player charts."
    },

    {
        id: "dota-2", status: "launched", title: "Dota 2",
        studio: "Valve", genre: "Strategy", platform: "PC (Steam) · Free to play",
        hue: 0, url: "https://store.steampowered.com/app/570/",
        description: "A deep five-versus-five battle arena game with a huge competitive scene."
    },

    {
        id: "path-of-exile-2", status: "launched", title: "Path of Exile 2",
        studio: "Grinding Gear Games", genre: "Action RPG", platform: "PC (Steam) · Free to play",
        hue: 25, url: "https://store.steampowered.com/app/2694490/",
        description: "A dark action RPG packed with loot, builds and tough bosses."
    },

    {
        id: "marvel-rivals", status: "launched", title: "Marvel Rivals",
        studio: "NetEase Games", genre: "Shooter", platform: "PC (Steam) · Free to play",
        hue: 225, url: "https://store.steampowered.com/app/2767030/",
        description: "A team-based hero shooter starring Marvel characters."
    },

    // ---------- Coming soon (confirmed by two release-calendar sites) ----------
    {
        id: "metro-2039", status: "upcoming", title: "Metro 2039", studio: "4A Games",
        genre: "Shooter", platform: "PC, PS5, Xbox Series X|S", releaseDate: "2027-02-04", hue: 205,
        description: "The next post-apocalyptic shooter in the Metro series."
    },

    {
        id: "spyro-realm-beyond", status: "upcoming", title: "Spyro: A Realm Beyond", studio: "Toys for Bob",
        genre: "Platformer", platform: "PC, PS5, Xbox Series X|S, Switch 2", releaseDate: "2027-04-02", hue: 275,
        description: "The purple dragon returns in an open-world 3D adventure."
    },

    {
        id: "ff7-revelation", status: "upcoming", title: "Final Fantasy VII Revelation", studio: "Square Enix",
        genre: "RPG", platform: "PC, PS5, Xbox Series X|S", releaseDate: "2027-04-08", hue: 175,
        description: "The final chapter of the Final Fantasy VII remake trilogy."
    },

    {
        id: "god-of-war-laufey", status: "upcoming", title: "God of War Laufey", studio: "Santa Monica Studio",
        genre: "Action", platform: "PS5", releaseDate: "2027-05-20", hue: 8,
        description: "A new God of War adventure, exclusive to PlayStation 5."
    }
];