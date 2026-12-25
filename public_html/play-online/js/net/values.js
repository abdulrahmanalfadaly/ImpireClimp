// What everything is normally worth when people trade. The shop prices are not here and do not change.
// These can be changed on the dashboard, under Money and prices. What is set there is saved with the city and wins over this file.
export const VALUES = {
  // Things from the garage, for a two star repair. One star is worth 0.8 of this, three stars 1.2, not fixed yet 0.4.
  items: {
    skateboard: 38,    // Skateboard
    boombox: 60,       // Boombox
    bike: 118,         // Bike
    console: 225,      // Game console
    drone: 490,        // Drone
    moped: 1380,       // Moped
    car: 6500,         // Classic car
    plane: 27000,      // Small plane
  },
  // Rare finishes: how many times the normal value. Buyers at the garage pay by these too.
  finishes: { gold: 3, crystal: 5, galaxy: 9 },
  // Baby pets.
  pets: {
    pup: 90,           // Biscuit
    cat: 90,           // Mochi
    duck: 240,         // Captain
    fox: 1800,         // Ember
    robo: 12000,       // Bolt
    bunny: 110, turtle: 130, penguin: 320, panda: 450, unicorn: 2600, dragon: 15000, comet: 22000,
    deer: 2200, bee: 2200, crab: 2200, bat: 2200, // only in one season
    egg: 400, skyegg: 3000, winteregg: 750, springegg: 750, summeregg: 750, autumnegg: 750,
  },
  // How many times the baby value a Baby, Young, Grown, Star and Shining pet is worth. A shining pet is made of four stars.
  petStages: [1, 1.5, 2.4, 4, 18],
  // Outfits.
  style: {
    beanie: 20,        // Beanie
    shades: 35,        // Shades
    flower: 40,        // Flower crown
    pack: 60,          // Backpack
    phones: 120,       // Headphones
    round: 50,         // Round glasses
    cape: 450,         // Hero cape
    helmet: 2500,      // Space helmet
    wings: 12000,      // Gold wings
    crown: 40000,      // Crown
  },
  // Things to ride.
  rides: {
    board: 60,         // Skateboard
    scooter: 400,      // E-scooter
    car: 9000,         // Sports car
  },
  // Furniture.
  furniture: {
    crate: 8,          // Fruit crate table
    plant: 15,         // Leafy plant
    rug: 25,           // Round rug
    lamp: 30,          // Floor lamp
    beanbag: 45,       // Beanbag
    easel: 60,         // Mural print
    shelf: 80,         // Bookshelf
    desk: 110,         // Desk and chair
    bed: 180,          // Proper bed
    sofa: 260,         // Big sofa
    tank: 350,         // Fish tank
    tv: 600,           // Giant TV
    setup: 900,        // Gaming setup
    drums: 1200,       // Drum kit
    neon: 1500,        // Neon climb sign
    cabinet: 2400,     // Arcade cabinet
    scope: 3200,       // Telescope
    jukebox: 4500,     // Jukebox
    piano: 9000,       // Grand piano
    hottub: 16000,     // Hot tub
    robot: 30000,      // Robot butler
    statue: 75000,     // Golden you
  },
  // Slices of shops are worth what the city sells them for, so they are not in this list.
};
