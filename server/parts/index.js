// The parts of the city. Each one looks after a place or a kind of play, and any of these can be left out:
//   name        what its data is called when it is sent to players
//   load(c, d)  start from saved city data `d` (which may be from before this part existed)
//   pack(c)     what to add to the saved city
//   feed(c)     what everyone should know about it, sent again whenever c.fresh[name] is set
//   profile(c, r)  what to add to a person's public profile
//   tick(c, dt), day(c), join(c, r), leave(c, r), gone(c, r)   gone is for somebody the admin removed
//   moved(c, id)   somebody took a step
//   actions     what a person can ask for, and `quiet` the ones after which nobody's money or things changed
import rules from '../control.js';
import companies from './companies.js';
import homes from './homes.js';
import rooms from './rooms.js';
import inside from './inside.js';
import square from './square.js';
import pets from './pets.js';
import park from './park.js';
import work from './work.js';
import sea from './sea.js';
import together from './together.js';
import money from './money.js';
import rob from './rob.js';
import hide from './hide.js';
import truck from './truck.js';
import glide from './glide.js';
import course from './course.js';
import climb from './climb.js';
import fire from './fire.js';
import present from './present.js';
import evening from './evening.js';
import pose from './pose.js';
import book from './book.js';

export const PARTS = [rules, companies, homes, rooms, inside, square, pets, park, work, sea, together, money, rob, hide, truck, glide, course, climb, fire, evening, present, book, pose];
