// The story of Dead Signal, written by Ted. Spoiler-free: only what a survivor can know from the start.
// CHAPTERS is the reading order. The short version comes first and links to the rest.
import { esc, note } from './site.mjs'

const quote = (title, text) => note(title, `<p>${text}</p>`)

const CHAPTERS = [
  {
    slug: 'lore', title: 'The story in one minute', nav: 'The short version', fq: '107.1',
    desc: 'The story of Dead Signal in about a minute: what happened to Chernarus, what is left and what you can do about it.',
    lede: 'No time for nine chapters? This is all you need to know.',
    body: `
<h2>What happened</h2>
<p>People in Chernarus got sick. The hospitals filled up, the phones stopped working, and the sick turned violent. The government promised to take everyone somewhere safe. Many of the families who waited were never heard from again.</p>
<p>The rest of the world was scared of the sickness and closed the borders. No ships, no planes. Then, one Thursday, it all fell apart. Within days the radio stations were silent.</p>
<h2>What is left</h2>
<ul>
  <li>The infected. They used to be ordinary people.</li>
  <li>A few survivors, some friendly and some not, and traders living on a ship.</li>
  <li>Locked labs under the ground, with the lights off and supplies still inside. A group called Meridian built them, and the army moved in later.</li>
  <li>Radios that sometimes talk when nobody should be there. Survivors call that a dead signal.</li>
</ul>
<h2>What you can do</h2>
<p>Nobody is coming to rescue you, and nobody says you have to be a hero. Build a home, fix a car, hunt, trade. Or find the keycards, open the labs and work out what really happened.</p>
<p>Want more? Start with the <a href="@/lore-prologue/">prologue</a>.</p>
{{CHAPTERS}}`,
  },
  {
    slug: 'lore-prologue', title: 'Prologue', nav: 'Prologue', fq: '107.2',
    desc: 'The prologue of the Dead Signal story: the promise, the last broadcast and the people left in Chernarus.',
    lede: 'There used to be a road to every town in Chernarus.',
    body: `
<p>When the sickness came and the roads disappeared, the government promised another way out.</p>
<p>Beneath the old military installations were research facilities that had never appeared on any public map. Their receiving rooms opened. Their doors closed. Emergency stores were filled, soldiers were deployed, and families were told to wait for transport.</p>
<p>Some of those families were never heard from again.</p>
<p>The last broadcast asked anyone listening to record the date.</p>
<p>Now the forest grows over the checkpoints. An abandoned ship lies poisoned along the coast. Lights still burn on an offshore platform. Deep in the earth, the old receiving gates occasionally come back to life, admitting strangers to rooms filled with the remains of a civilization that thought it had planned for everything.</p>
<p>The people left alive have different ideas about what happened. Some blame the military. Some blame the scientists. Some believe the voices on the radio belong to the dead.</p>
<p>Nobody has the whole story.</p>
<p>You don't need to find it. You can build a home, repair a car, hunt in the hills or make a living trading with the people who remain. But if you follow the old frequencies, recover the forgotten keys and enter the places the government tried to seal, you might discover why the world stopped answering.</p>
<p>And why something never stopped calling.</p>
<p><strong>Welcome to Dead Signal.</strong></p>`,
  },
  {
    slug: 'lore-before', title: 'Before the dead', nav: 'Before the dead', fq: '107.3',
    desc: 'Chernarus before the outbreak: the Kamen listening stations, the Meridian Foundation and Object 61.',
    lede: 'Long before anyone got sick, somebody was digging under Chernarus.',
    body: `
<h2>The Kamen listening stations</h2>
<p>From 1983 to 1991 Chernarus kept a chain of civil-defense listening stations. The Kamen program had an ordinary purpose: tracking storms, emergency radio traffic and changes in the atmosphere. Several stations were built beneath military sites, because protected rooms already existed there.</p>
<p>At Kamen-4 an engineer named Olek Havel wrote down something odd. Two receivers picked up the same pattern of interference even when their aerials were disconnected. A third receiver, hundreds of kilometers away, recorded it too.</p>
<p>Havel called it the <strong>Still Channel</strong>. There were no words in it. It came and went. The paper logs were put down to faulty equipment and filed away.</p>
<p>The stations closed one by one as the money ran out. A handful became storage rooms and shelters. Havel died without learning what he had heard.</p>
<h2>The Meridian Foundation</h2>
<p>Around the turn of the century a civilian research group obtained the old Kamen records and bought several of the abandoned sites. It called itself the <strong>Meridian Foundation</strong>. Its public documents promised communications for remote villages, rescue workers and hospitals when the power was out.</p>
<p>What it built looked nothing like a brochure. Battered concrete, green lower walls, exposed wiring, warning lamps and analog dials. Equipment was rebuilt again and again, never replaced.</p>
<h2>The soldiers arrive</h2>
<p>Then the military became interested. It offered money and wanted a place in the project in return. Old tunnels and Cold War bunkers were joined together, new floors were dug, and stores were filled for an emergency nobody would describe.</p>
<p>The largest site was <strong>Object 61</strong>. Contractors who worked there remember long corridors, locked doors and confidentiality papers for the smallest repair. Offshore, a platform went up. On paper it was for ocean monitoring.</p>
<p>The people in the towns above knew very little about any of it. Most of them never asked.</p>`,
  },
  {
    slug: 'lore-outbreak', title: 'The outbreak', nav: 'The outbreak', fq: '107.4',
    desc: 'How the outbreak looked to the people of Chernarus, from the first patients to the last broadcast.',
    lede: 'It did not begin with sirens. It began with a few people in a waiting room.',
    body: `
<h2>The first patients</h2>
<p>It was autumn. People with fever and deep confusion were brought into clinics across Chernarus. Some were mistaken for injured or drunk. Then they got worse, quickly.</p>
<p>The official papers call it Chernarus neurological syndrome, or CNS-0. Survivors stopped using formal names and called the sick the infected.</p>
<h2>Nobody knew what to believe</h2>
<p>Hospitals filled. Medical staff became sick. Communications failed. School gyms became reception centers. Families took relatives away from the official shelters because they did not trust the authorities.</p>
<p>The public heard a new explanation every day: something in the environment, a dangerous illness, foreign interference, an industrial disaster. Officials kept saying things were under control, and when the restrictions came nobody believed them any more.</p>
<h2>Another way out</h2>
<p>Soldiers were sent to hospitals and supply stations. With the roads blocked, the government opened doors that had never been on a map. Medicine arrived in places that had been cut off. People were taken underground and told that transport was waiting.</p>
<p>For a time it saved lives. For thousands of people it was their last chance.</p>
<p>Then the infected were inside as well. Whole sections sealed themselves, with people on both sides of the locked doors. That is why you still find infected in places that should have been secure. Some were civilians waiting to leave. Others were medical staff, engineers and guards.</p>
<h2>Dead Thursday</h2>
<p>The last week of organized radio ended on a Thursday. Survivors call it <strong>Dead Thursday</strong>. Ask three people what happened that day and you get four answers.</p>
<p>The ordinary radio stations fell silent over the following days. No full account of Dead Thursday survives.</p>`,
  },
  {
    slug: 'lore-after', title: 'The world left behind', nav: 'The world left behind', fq: '107.5',
    desc: 'Chernarus six months after the last broadcast: empty roads, the infected and the meaning of a dead signal.',
    lede: 'Six months after the last broadcast, the roads are empty and a dry jacket is worth something.',
    body: `
<h2>Six months later</h2>
<p>Ordinary items have become valuable again: matches, medicine, a dry jacket, an intact car, a charged battery. People shelter in hunters' cabins, damaged police buildings, small camps and fortified settlements.</p>
<p>Some generators still make noise. Old emergency announcements still play. In the woods, lights flicker at a station everyone swears has been dead for months.</p>
<p>The underground facilities never got the order to shut down. Some still check their supplies, keep their doors locked and send warnings to staff who are long gone. Survivors call the machines that lead there <strong>gates</strong>. The people who used to work on them call them <strong>Transits</strong>.</p>
<h2>The infected</h2>
<p>The infected are what is left of ordinary people. The sickness makes them violent and lost, and nobody understands how it ends. Nobody commands them.</p>
<p>Look at where they stand. A medical wing has patients and staff. A military wing has guards. An evacuation room has the people who never made it out. The place tells you who they were.</p>
<h2>Dead signals</h2>
<p>At first, survivors believed a government somewhere outside was preparing a rescue. Months went by. Scraps of reports came in over the radio, but every attempt to call for help failed.</p>
<p>So <strong>dead signal</strong> became the word for any transmission that cannot be traced to a living person. A real voice on the radio is a reason to celebrate. The other kind keeps people awake.</p>
<h2>And you</h2>
<p>You are an ordinary survivor. No secret family, no special powers, no destiny. Be a trader, a hunter, a medic, a scavenger, a mercenary or a hermit in the hills. The story is out there for anyone who wants it. It will not chase you.</p>`,
  },
  {
    slug: 'lore-closed-coast', title: 'The closed coast', nav: 'The closed coast', fq: '107.6',
    desc: 'Why nobody leaves Chernarus: the Blackwater Accord, the Quiet Line and the fishing boat Lark.',
    lede: 'They told us the roads were closed for our protection. Then they said the ports were closed for everyone else\'s.',
    body: `
<h2>The Blackwater Accord</h2>
<p>In the early weeks Chernarus could still be reached. Foreign volunteers offered supplies. Ferries carried passengers. Neighboring countries took in refugees and asked for reliable information about the illness.</p>
<p>They did not get it. Nobody could say which towns were clear, when a boat had last been inspected or whether a departure paper could be trusted. So the neighbors agreed on a temporary measure, the <strong>Blackwater Accord</strong>. It closed the land border, the sky and the sea around Chernarus.</p>
<p>It was meant to be lifted once medical screening and communications worked again. Then the hospitals collapsed, and those conditions could never be met. After a serious incident at a foreign port, the last flights and relief convoys were stopped too.</p>
<p>Overnight, a temporary safeguard became a border no ordinary survivor could cross.</p>
<h2>The Quiet Line</h2>
<p>Patrol ships held the edge of the closed waters and turned boats around. The surviving military called it the <strong>Quiet Line</strong>. Fishermen called it the end of the world.</p>
<p>The first escape attempts ended in forced returns, damaged boats and disappearances. Some crews came back frightened and silent. Others spoke of searchlights through the fog and vessels that would not answer.</p>
<p>The world outside stopped answering. The warning did not. It still loops at several coastal stations:</p>
${quote('Coastal warning', 'Attention all vessels. You are approaching a restricted maritime boundary. Return to an authorized inshore anchorage. No external port clearance is available. This notice remains in effect until rescinded.')}
<p>Nobody knows whether anyone is still out there enforcing it. A distant light could be a patrol, an empty station or a ship left adrift.</p>
<h2>The boat that tried to escape</h2>
<p>Eighteen days after Dead Thursday a fishing boat named the <strong>Lark</strong> left a small coastal settlement. Its captain, Marek Doma, believed the quarantine was over because the foreign stations had gone quiet. His daughter had heard a transmission that seemed to offer safe passage.</p>
<p>Marek reported that the coast was disappearing behind them. Later he reported a warning to turn back. The crew argued about whether it was a recording or a person. The last words anyone understood were these:</p>
${quote('The Lark, last call', 'We can hear the warning. We are not infected. We have children aboard. Tell us where you want us to go.')}
<p>Three days later the Lark was found drifting close to shore. The logbook and the crew's belongings were still aboard. The crew was not. No bodies were ever found.</p>
<p>Every experienced coastal trader tells this story, and each one ends it differently.</p>
<h2>Why nobody comes in</h2>
<p>The ports stopped answering, so the merchant ships stopped coming. Pilots get no weather report, no runway status and no clearance. Anyone outside who could still send help has nowhere safe to send it.</p>
<p>What the relief effort left behind is still here, in warehouses, abandoned vehicles, containers and locked emergency rooms.</p>
<p>Nobody knows whether the silence beyond the coast means death, distance, or waiting.</p>
${quote('Overheard on the coast', 'We used to call Chernarus home because we were born here. Now some of us call it home because it is the only place that still knows our names.')}`,
  },
  {
    slug: 'lore-places', title: 'Places survivors talk about', nav: 'Places', fq: '107.7',
    desc: 'The places in the Dead Signal story: the towns, the gates, Object 61, the oil rig, the poisoned wreck and the trader ship.',
    lede: 'What people say about the places you will hear of first. How to find them is up to you.',
    body: `
<h2>The towns and the countryside</h2>
<p>Not everything happened underground. A farmer remembers soldiers carrying injured people into a field hospital. A village radio host kept transmitting after being ordered off the air. A police locker holds a missing-person case nobody closed.</p>
<h2>The gates</h2>
<p>Eight-sided frames of heavy, weathered steel, with a ramp in front and old dials on the side. They look like something a state power company would build in a tunnel. Step in and you arrive somewhere else. Most survivors have no idea how they work, and the people who do are careful who they tell.</p>
<h2>Object 61</h2>
<p>The one everybody has heard of. You can see its age as you walk through it. The oldest parts are plain bunker, with paper logs and crumbling concrete. Then come the laboratories and offices. Last come the heavy blast doors, the guarded stores and field equipment that was set up in a hurry. The corridors do not follow one plan, because it was never built to one.</p>
<p>It is not the only site under Chernarus. For the practical side, see <a href="@/labs/">Underground labs</a> and <a href="@/research-facility/">Research Facility</a>.</p>
<h2>The oil rig</h2>
<p>Lights still burn on <strong>Kraken Deep</strong>, the platform offshore. When the mainland went quiet, part of its security force stayed aboard and kept following the last order it had been given. The government that gave the order is gone. The guards are not, and they do not welcome visitors.</p>
<h2>The poisoned wreck</h2>
<p>The <strong>Mercy Star</strong> lies aground on the coast with a gas zone around it. It carried medical supplies, and later families and wounded people who hoped for a safe port. The infected aboard were its passengers and crew. Bring a gas mask and some respect.</p>
<h2>The market ship</h2>
<p>The other ship is alive. Mechanics, fishermen, medics and scavengers keep it going together, and the first rule aboard is no fighting. They gave up on rescue from outside and started looking after each other. The ship will never sail again, so its top deck became a community center, with a well, a soup kitchen and a garden. See <a href="@/market/">Market</a>.</p>`,
  },
  {
    slug: 'lore-groups', title: 'The groups', nav: 'The groups', fq: '107.8',
    desc: 'The groups in the Dead Signal story: Meridian Remnants, the National Continuity Directorate, Wayfarers, the Ward, the Salvage Union and the Quiet Frequency.',
    lede: 'Few people survive alone for long. These are the names you hear around a campfire.',
    body: `
${note('Story groups', '<p>These groups belong to the story. For the armed crews that roam the map in game, see <a href="@/factions/">Factions</a>.</p>')}
<h2>The Meridian Remnants</h2>
<p>Former researchers, technicians and engineers who each know a piece of what was built under Chernarus. They believe that knowledge could help rebuild the world, and they disagree about how much risk that is worth. They are not an army.</p>
<h2>National Continuity Directorate</h2>
<p>What remains of the military command that guarded the protected sites. Some of its people help communities, some guard their own stores, and some treat old instructions as permanent law. The uniform no longer tells you whose side someone is on.</p>
<h2>The Wayfarers</h2>
<p>Mechanics, hunters, fishermen, travelers and traders. They learned that survival depends on routes and on people. They recover vehicles, look for the missing and carry supplies. Their creed is simple: a working road is worth more than a flag.</p>
<h2>The Ward</h2>
<p>Former hospital workers and volunteers who still care for survivors. They keep the medical records and the names of the people lost in quarantine. They know the names of infected patients who were once their friends.</p>
<h2>The Salvage Union</h2>
<p>A loose crowd of scavengers, offshore contractors and independent traders. They want what is still locked away, and many people depend on what they bring back. The worst of them sell fake credentials and rumors. The best of them say that nobody owns what the old world left behind.</p>
<h2>The Quiet Frequency</h2>
<p>A small community that listens to the transmissions nobody can explain. Some of them simply want to investigate. Others hear meaning in plain static and cannot let it go. If a radio carried the voice of someone you lost, how hard would it be to switch it off?</p>`,
  },
  {
    slug: 'lore-people', title: 'The people who remember', nav: 'The people', fq: '107.9',
    desc: 'Characters of the Dead Signal story as a new survivor would meet them: Gauge, Sofia, Petrenko, Sokolov, Radan, Moth and Brother Tomas.',
    lede: 'Everyone still alive has a version of what happened. These are some of the people in the story, as a stranger would first hear them.',
    body: `
${note('You can meet them', '<p>All seven are in the game and have work for you. See <a href="@/quests/">Quests</a> for where they stand.</p>')}
<h2>Mikhail Orlov, called Gauge</h2>
<p>A Wayfarer mechanic with a dry sense of humor. During the emergency he drove families out in an aging van. His rule: nobody waits for a ride without learning how to help fix one.</p>
${quote('Gauge', 'Guns don\'t impress me. A car that starts twice in winter? Now that\'s engineering.')}
<h2>Sofia Beran</h2>
<p>She worked at a local radio station and stayed on the air as the news turned into emergency updates. She used the radio to reunite families until the power failed. Now she keeps the missing-person notices and collects recordings, letters and papers, because somebody has to write down what really happened.</p>
${quote('Sofia', 'Everyone has a theory. Bring me something with a date, a name or a signature.')}
<h2>Dr. Ana Petrenko</h2>
<p>A physician who worked on the quarantine and never stopped treating people. She keeps the names of her first patients in a handwritten book. There is no cure. She does not think that means there is no hope.</p>
${quote('Petrenko', 'Don\'t tell me you killed twenty infected. Tell me whether you found the medicine.')}
<h2>Dr. Viktor Sokolov</h2>
<p>An engineer who once worked for Meridian. He travels with a portable radio, an old toolkit and three clocks that do not agree. He has no patience for stories about magic portals. He knows technicians, electricians and laborers built those machines.</p>
${quote('Sokolov', 'That machine didn\'t come from space. I know because I spent three years trying to get its doors to close.')}
<h2>Colonel Ilya Radan</h2>
<p>He commanded soldiers of the Continuity Directorate during the outbreak. Some of the people who served under him idolize him. Others despise him. He keeps his old radio turned off.</p>
${quote('Radan', 'They\'ll tell you we abandoned the towns. I\'d like you to see what we actually did before you decide.')}
<h2>Elena Zelená, called Moth</h2>
<p>She grew up on the road in a family of traders. For the Salvage Union she deals in keys, old charts and harbor records. She sells information and never promises you will get there.</p>
${quote('Moth', 'Water\'s useful. It\'ll take you to the rig, or to another town, or halfway home before your engine dies. It won\'t promise there\'s a world waiting at the other end.')}
<h2>Brother Tomas</h2>
<p>A quiet man who used to be a caretaker in the country. He lost his sister in the outbreak. He listens to old radios and teaches people to compare recordings before they believe one.</p>
${quote('Tomas', 'Sometimes I hear my sister. Sometimes I hear the weather. The radio is kinder to me than the weather.')}`,
  },
  {
    slug: 'lore-papers', title: 'Found papers', nav: 'Found papers', fq: '108.0',
    desc: 'Papers and radio messages from the early days of the outbreak in the Dead Signal story.',
    lede: 'A few scraps from the days before the silence. Nobody who wrote them knew how it would end.',
    body: `
<h2>From before</h2>
${quote('Contractor time sheet', 'Meridian contractor 42. Jobs this week: replace window seals at the southern receiving annex, repair ceiling lights near medical intake, deliver two crates of electrical fittings to Object 61. Invoice returned again. They want me to sign another confidentiality paper just to fix a door. If the lights fail during tonight\'s test it isn\'t my fault.')}
<h2>From the first weeks</h2>
${quote('Police dispatch book', 'Reports of disoriented patients near the clinic. Officers requested another ambulance. No answer from regional dispatch. School gym opened as a temporary reception center. Volunteer driver arrived with blankets and drinking water. Staff are to record the names of anyone leaving for another site.')}
${quote('A child\'s drawing', 'A yellow sun, a bus, two stick figures and a building with green walls. Beneath them: Mama says we will go someplace safe. Papa says it isn\'t far.')}
${quote('Harbor notice', 'BLACKWATER ACCORD. DEPARTURES SUSPENDED. ALL UNCONFIRMED ARRIVALS SHALL REMAIN OUTSIDE THE RESTRICTED REGION. AWAIT CIVIL AUTHORITY INSTRUCTIONS.')}
<h2>From the radio</h2>
${quote('Village radio sign-off', 'Road north of the clinic is closed. If you have family awaiting transport, report to the station with their name and last known location. Do not rely on rumors about the coast. We are still taking messages.')}
${quote('Sofia\'s notebook', 'The warning has played every day for eleven weeks. It doesn\'t change when we ask it a question. That is not the same thing as somebody still being there.')}
<h2>Written on a wall</h2>
<ul>
  <li>Some radios never stopped asking for help.</li>
  <li>The soldiers were supposed to hold the line. The doctors were supposed to save the sick. The machines were supposed to bring everyone home.</li>
  <li>A key opens a door. A name explains why it was locked.</li>
  <li>The world went quiet. Something kept transmitting.</li>
</ul>
<p>That is as far as anyone can tell you. The rest is still out there. Keep your radio on.</p>`,
  },
]

const chapterList = `<h2>The full chapters</h2><ul class="toolnav">${CHAPTERS.slice(1).map((c, i) => `<li><a href="@/${c.slug}/"><b>${i + 1}. ${esc(c.nav)}</b><span>${esc(c.lede)}</span></a></li>`).join('')}</ul>`

const link = (c, rel, label) => (c ? `<a rel="${rel}" href="@/${c.slug}/"><span>${label}</span><b>${esc(c.nav)}</b></a>` : '<span></span>')

export function addLorePages(pages) {
  CHAPTERS.forEach((c, i) => {
    pages.push({
      slug: c.slug, title: c.title, nav: c.nav, fq: c.fq, desc: c.desc, station: 'world',
      body: `
<h1>${esc(c.title)}</h1>
<p class="lede">${c.lede}</p>
${c.body.replace('{{CHAPTERS}}', () => chapterList)}
<nav class="chapnav" aria-label="Story chapters">${link(CHAPTERS[i - 1], 'prev', 'Previous')}${link(CHAPTERS[i + 1], 'next', 'Next')}</nav>
<p class="byline">Story written by Ted.</p>`,
    })
  })
}
