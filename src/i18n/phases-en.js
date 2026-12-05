// English editorial map for the 60 canonical phases (issue #10).
// Keys are the exact ids from src/data/briefings.js (ALL_PHASES).
// title/summary/client/chapter cover every phase. notes/rundown are translated
// for F1-F20; the remaining phases intentionally keep the PT text (documented
// fallback in localizePhase), so EN/ES stay structurally identical.
export const PHASES_EN = {
  'f0-tutorial': {
    title: 'A1 · Getting to know the workbench',
    client: 'Production company · first day',
    summary: 'Your first day. The instructor asks only for the basics: pick a camera and a tripod from the catalog and place both on the workbench. No power, cable, monitor, stream or internet yet.',
    chapter: 'Assembly assistant'
  },
  'f0-02-energia': {
    title: 'A2 · Powering up the camera',
    client: 'Production company · first day',
    summary: 'Now just the camera. The instructor wants to see you find the power input and get the device running, with no monitor and no video cable.',
    chapter: 'Assembly assistant'
  },
  'f0-03-imagem': {
    title: 'A3 · My first picture',
    client: 'Production company · first day',
    summary: 'The camera already powers on. Now the instructor asks for the first image: an HDMI cable from the camera output to the monitor input, with both devices powered.',
    chapter: 'Assembly assistant'
  },
  'f0-04-audio': {
    title: 'A4 · My first audio',
    client: 'Production company · first day',
    summary: 'The image is up. Now for sound: the instructor hands you a wired microphone and a mixer and asks you to carry the audio to the mixer.',
    chapter: 'Assembly assistant'
  },
  'f0-05-conversor': {
    title: 'A5 · Inputs and converters',
    client: 'Production company · first day',
    summary: 'The monitor only has HDMI and the camera is far away, so the instructor asks for the professional path: SDI from the camera to an SDI → HDMI converter, then HDMI from the converter to the monitor.',
    chapter: 'Assembly assistant'
  },
  'f0-06-captura': {
    title: 'A6 · Capturing the camera',
    client: 'Production company · first day',
    summary: 'The computer has arrived. The instructor asks for the camera to feed it: HDMI from the camera into the USB capture device, and the capture device into a USB port on the computer. The monitor shows what the computer receives.',
    chapter: 'Assembly assistant'
  },
  'f0-07-transmissao': {
    title: 'A7 · First live stream',
    client: 'Production company · first day',
    summary: 'The image reaches the computer. Now the instructor wants to see the program go out: a network cable from the computer to the venue internet, with the camera feeding the computer and the monitor keeping watch.',
    chapter: 'Assembly assistant'
  },
  'f0-08-avaliacao': {
    title: 'A8 · Assistant assessment',
    client: 'Production company · practical assessment',
    summary: 'End-of-day assessment: build a complete workbench on your own with camera, tripod, capture, computer, monitor, microphone, mixer, power and internet. If the signal arrives and the budget holds, you are promoted to assembly operator.',
    chapter: 'Assembly assistant'
  },
  'b1-gravacao': {
    title: 'B1 · Recording a podcast',
    client: 'Small studio · episode recording',
    summary: 'Your first job as an operator: record a podcast episode in video and audio, with no stream. The camera must appear on the monitor and on the video recorder, and the microphone must reach the audio recorder.',
    chapter: 'Assembly operator'
  },
  'b2-reuniao': {
    title: 'B2 · Hybrid meeting',
    client: 'Office · meeting with remote participants',
    summary: 'A hybrid meeting: some people are in the room, some are on the call. The camera and microphone feed the computer, the room TV shows the program and the meeting goes out to the internet.',
    chapter: 'Assembly operator'
  },
  'f1-forum': {
    title: 'Phase 1 · Conference with a keynote',
    client: 'City Chamber of Commerce',
    summary: 'A 3-hour event in an auditorium, streamed live over the internet. You build the entire production from scratch.',
    chapter: 'Fundamentals',
    notes: [
      'The audience ambience (clapping, questions) must be in the stream.',
      'The venue has only 3 outlets and one wired internet point near the house mix.',
      'The client pays a flat $ 4,000 for the event. Setup cost includes equipment, cables and crew; whatever remains is the production company’s profit.'
    ],
    rundown: [
      ['00:00', 'Opening slate', 'A static graphic with the event name, played from the computer.'],
      ['00:01', 'Host enters', 'Opens the event walking across the stage with a wireless microphone.'],
      ['00:05', 'Intro video', 'A 2-minute institutional video.'],
      ['00:08', 'Keynote', 'The speaker talks at the podium with a microphone and shows PowerPoint slides from their laptop.'],
      ['00:08', '3 cameras', 'Wide shot, stage close-up and audience, cut live.'],
      ['02:50', 'Closing video', 'Sponsor video and end of stream.']
    ]
  },
  'f2-podcast': {
    title: 'Phase 2 · Two-camera podcast',
    client: 'Interview channel (weekly podcast)',
    summary: 'A 1h30 recording and live stream in a small studio. Two hosts and a guest talk around a table, and the episode goes live on the internet while it records.',
    chapter: 'Small productions',
    notes: [
      'Small studio: cameras, console and house mix are only a few meters apart. HDMI cable is enough.',
      'Each participant must hear the others in their headphones (return feed). Without it, they talk over each other.',
      'No wireless microphone and no slides: everyone stays seated.',
      'The studio has only 3 outlets and one wired internet point.',
      'The client pays a flat $ 2,700 per episode. Whatever remains after equipment, cables and crew is the production company’s profit.'
    ],
    rundown: [
      ['00:00', 'Opening ident', 'A short video with the channel logo, played from a computer.'],
      ['00:01', 'Welcome', 'The two hosts open the episode and call in the guest.'],
      ['00:05', 'Conversation', 'Three people talking at the table, each with their own microphone.'],
      ['00:05', '2 cameras', 'One on the wide table shot and one on the guest. The operator cuts between them as people speak.'],
      ['01:25', 'Wrap-up', 'Thank-yous and a closing slate with the channel’s social handles.'],
      ['01:30', 'End of stream', 'Off air and the recording stops.']
    ]
  },
  'f3-culto': {
    title: 'Phase 3 · Service with a live band',
    client: 'Neighborhood Baptist Church (media team)',
    summary: 'A two-hour Sunday evening service with a live band. The church wants to stream on the internet and show the same program on the sanctuary screen.',
    chapter: 'Music and entertainment',
    notes: [
      'The band and the pastor are already miked by the church sound tech. Don’t mic everything again: ask for an auxiliary output (XLR) from the PA console.',
      'The PA console mixes only what is on stage. The congregation singing needs its own ambience microphone, or the stream sounds empty.',
      'The program (the switcher output) also goes to the sanctuary screen, which has an HDMI input and sits near the house mix.',
      'The house mix is at the back of the sanctuary: the wide camera is right beside it, but the stage and podium cameras are about 25 m away. HDMI cable will not carry a reliable signal that far.',
      'The venue provides only 3 outlets near the house mix and one wired internet point.',
      'The church pays a flat $ 3,000 for the service. Whatever remains after equipment, cables and crew is the production company’s profit.'
    ],
    rundown: [
      ['19:00', 'Opening', 'Slate with the church name and a countdown, played from the computer.'],
      ['19:05', 'Worship with the band', 'Band on stage and congregation singing. Song lyrics appear on screen.'],
      ['19:05', '3 cameras', 'Wide shot from the back of the sanctuary, stage camera (band) and podium camera.'],
      ['19:35', 'Announcements', 'Weekly announcements graphic, played from the computer.'],
      ['19:45', 'Pastor’s message', 'The pastor preaches at the podium for about 50 minutes.'],
      ['20:35', 'Closing worship', 'The band returns, the congregation sings along, lyrics on screen.'],
      ['20:55', 'Closing', 'Final prayer, slate with the church’s social handles and end of stream.']
    ]
  },
  'f4-culto-completo': {
    title: 'Phase 4 · Full-scale service setup',
    client: 'Neighborhood Baptist Church (its own media team)',
    summary: 'The church has built its own media team and wants the full setup: switching on one computer, streaming on a separate computer, 4 cameras, its own audio console, lyric projection on the screen and return TVs on stage. A two-hour Sunday evening service.',
    chapter: 'Music and entertainment',
    notes: [
      'Separate the roles: one computer does the switching and another (the encoder) only streams. The program leaves the switcher’s video output and enters a capture device on the encoder. Only the encoder goes to the internet: if the switcher freezes and needs a restart, the stream stays up.',
      'The projection team runs lyrics, announcements and Bible texts on its own computer. That image goes straight to the sanctuary screen and also enters the switcher as a source, so the stream shows the lyrics.',
      'On the stage floor, 2 return TVs face the platform: one with the lyrics (so the pastor and singers can follow) and one with the program (what is going out live). The church already has cable runs to the front of the stage: connect the TVs like any HDMI display.',
      'The stream has its own mix: a media audio console takes the pastor’s wireless microphone, the 2 wired vocal microphones (each on its own stand) and an ambience microphone for the congregation.',
      'The house mix is at the back of the sanctuary, near the screen. The 4 cameras are more than 25 m away: HDMI will not carry a signal that far.',
      'Power: 3 outlets near the house mix and 4 at the front of the stage, plus one wired internet point. Plug each device into the nearest outlet: gear on stage or in the sanctuary (cameras, return TVs) draws power on stage, without running a 25 m extension. A lot of gear needs power: count before you build.',
      'The church has budgeted $ 4,750 for the service. Whatever remains after equipment, cables and crew is the media team’s savings.'
    ],
    rundown: [
      ['18:50', 'Countdown', 'Slate with the church name running on the switcher computer. The stream is already live.'],
      ['19:00', 'Worship', 'Two vocalists lead worship on stage, each with a microphone on a stand. Lyrics appear on the sanctuary screen and in the stream.'],
      ['19:00', '4 cameras', 'Wide shot from the back of the sanctuary, stage (band), podium and a side camera covering the congregation.'],
      ['19:30', 'Announcements', 'Weekly announcement slides, run from the projection computer.'],
      ['19:40', 'Message', 'The pastor preaches with a wireless microphone, walking across the stage. Bible texts appear on the screen.'],
      ['20:35', 'Closing worship', 'The vocalists return, the congregation sings along with the lyrics on screen.'],
      ['20:55', 'Blessing and closing', 'Final prayer, slate with the church’s social handles and end of stream.']
    ]
  },
  'f5-show': {
    title: 'Phase 5 · Concert with cameras away from the house mix',
    client: 'Festival production company (main stage)',
    summary: 'A three-hour show on an open-air stage, with 4 cameras spread around and the band audio coming from the PA console. The house mix sits 30 m from the stage, and the program must reach the internet and two return TVs.',
    chapter: 'Music and entertainment',
    notes: [
      'The stage has 4 outlets and the house mix has 3. Don’t run a 30 m extension: each device should draw power from the nearest side.',
      'Cameras 2, 3 and 4 are far from the house mix. HDMI will not carry a signal 25 m; run SDI to the control position.',
      'The band audio is already mixed at the PA console. Ask for an auxiliary output instead of miking everything again. The audience needs an ambience microphone.',
      'Two TVs on the stage floor show the program so the band can follow what is on air. Both must receive the switcher output, not a loose camera.',
      'The vocalists need monitor feeds. An auxiliary output from the console feeds a headphone amplifier or an in-ear system.',
      'The production company has budgeted $ 5,000 for the show. Whatever remains after equipment, cables and crew is profit.'
    ],
    rundown: [
      ['19:00', 'Opening', 'Festival slate and countdown on the screen and in the stream.'],
      ['19:10', 'Main band', 'The band plays for 1h30. Audio already comes mixed from the PA console; the production only needs the auxiliary output.'],
      ['19:10', '4 cameras', 'Wide stage shot, camera on the walkway, camera in the crowd and a detail camera. Three are more than 25 m from the house mix.'],
      ['20:40', 'Stage change', 'Break with a sponsor video running from the playback server.'],
      ['21:00', 'Headliner', 'Second band, with two vocalists using in-ear monitors or wired headphones.'],
      ['22:00', 'Closing', 'Thank-yous, closing slate and off air.']
    ]
  },
  'f6-futsal': {
    title: 'Phase 6 · Futsal final in the gym',
    client: 'Regional futsal league',
    summary: 'The regional futsal championship final, streamed live to the internet. Three cameras, commentary, crowd sound and replay of the plays. The gym has wired internet near the officials’ table and outlets along the sidelines.',
    chapter: 'Sports',
    notes: [
      'Two cameras are across the court, more than 25 m from the house mix. Use SDI or a converter next to the camera.',
      'Commentary uses a wireless microphone. It needs a battery and a receiver; the receiver delivers XLR to the console.',
      'Crowd sound is part of the broadcast: without an ambience microphone, the game sounds like a silent match.',
      'The client wants goal replays. The replay server takes the cameras over SDI and sends the play back to the switcher.',
      'The gym provides 3 outlets near the house mix and 4 along the sideline. The internet link is wired.',
      'The league pays $ 6,000 for the broadcast. Crew, equipment and cables come out of that amount.'
    ],
    rundown: [
      ['19:00', 'Opening', 'League slate and team introductions.'],
      ['19:10', 'First half', 'Fast game, with commentary and crowd sound. The operator cuts between the wide shot, the follow camera and the goal camera.'],
      ['19:35', 'Halftime', 'Quick courtside interview and a replay of the best plays.'],
      ['19:50', 'Second half', 'Same setup, with immediate goal replays.'],
      ['20:30', 'Awards', 'Organizer speech, trophy presentation and closing.']
    ]
  },
  'f7-webinar': {
    title: 'Phase 7 · Corporate webinar',
    client: 'Technology company (HR department)',
    summary: 'A one-hour webinar for 300 employees, streamed over the internet. A host speaks into a microphone, a laptop runs the slides and a camera shows the studio. Small production, tight budget and no room for spare gear.',
    chapter: 'Fundamentals',
    notes: [
      'This is a lean production: one camera, one laptop and one microphone. Don’t add gear that isn’t in the checklist.',
      'The hardware switcher cuts between the two sources (camera and laptop) and streams over the network. No production computer needed.',
      'The headset microphone is XLR and plugs straight into an audio input on the switcher.',
      'The venue has 3 outlets and one wired internet point. A power strip handles the rest.',
      'The company pays $ 2,000 for the webinar. The budget is tight: every extra device comes out of profit.'
    ],
    rundown: [
      ['14:00', 'Opening', 'Slate with the webinar logo, generated on the slides laptop.'],
      ['14:02', 'Presentation', 'The host leads the agenda with a headset microphone and slides beside her.'],
      ['14:40', 'Questions', 'Chat questions read by the host. Audio is just her voice.'],
      ['15:00', 'Closing', 'Closing slate and off air.']
    ]
  },
  'f8-camara': {
    title: 'Phase 8 · City Council session',
    client: 'City Council',
    summary: 'A three-hour regular session, streamed live on the Council website. Two cameras cover the dais and the chamber, four microphones pick up the council members and the chair, and the session must be recorded for the minutes.',
    chapter: 'Small productions',
    notes: [
      'The Council has no broadcast crew: the production company brings cameras, audio and recording.',
      'There are 4 wired microphones: three on the council members’ desk and one podium microphone for the chair. Each goes into a channel on the audio console.',
      'The session must be recorded to file for the minutes, in addition to going live. The recorder stays off the live path.',
      'The chamber has 3 outlets and one wired internet point. The audio console and computer sit at the control position at the back of the room.',
      'The Council pays $ 3,800 for the session. Recording and the audio console must fit the budget.'
    ],
    rundown: [
      ['09:00', 'Opening', 'The chair opens the session at the podium with a fixed microphone.'],
      ['09:05', 'Agenda reading', 'The clerk reads the bills. Wide camera on the chamber.'],
      ['09:20', 'Discussion', 'Council members speak on individual microphones. The operator cuts between the desk and the chamber.'],
      ['11:30', 'Vote', 'Roll call, with audio from each member.'],
      ['12:00', 'Closing', 'The chair closes the session and the recording is finalized.']
    ]
  },
  'f9-telejornal': {
    title: 'Phase 9 · Live newscast',
    client: 'Local TV station',
    summary: 'A one-hour daily newscast, live. Three studio cameras, microphones for the anchor and guest, a teleprompter, CG with the interviewees’ names and a playback server for the packages. The program reaches the internet through an encoder separate from the switcher.',
    chapter: 'Television',
    notes: [
      'The teleprompter receives text from the switcher computer over HDMI. The anchor must look into the lens, not at paper.',
      'The CG is another video source: its HDMI output goes into a capture input on the switcher computer.',
      'The playback server runs the packages and the ident. Its HDMI output also feeds the switcher.',
      'The program goes to the internet through a separate encoder. The switcher computer is not connected directly to the internet: if it restarts, the stream keeps running.',
      'The control room has 3 outlets and the studio has 4, plus the wired internet point. That is a lot of equipment: plan the power strips.',
      'The station pays $ 6,500 for the newscast. Crew and equipment must fit the budget.'
    ],
    rundown: [
      ['18:00', 'Opening', 'Newscast ident running from the playback server.'],
      ['18:01', 'Headlines', 'The anchor reads from the teleprompter, with a name and title CG.'],
      ['18:10', 'Interview', 'The guest enters the studio. Camera 2 closes on the guest and camera 3 takes the two-shot.'],
      ['18:30', 'Field package', 'A recorded video runs from the playback server while the anchor comments.'],
      ['18:50', 'Weather', 'CG with map and temperatures.'],
      ['19:00', 'Closing', 'Credits and off air.']
    ]
  },
  'f10-debate': {
    title: 'Phase 10 · Election debate',
    client: 'TV station (election coordination)',
    summary: 'A two-hour live election debate with 4 candidates in the studio. Each candidate has a microphone and an earpiece feed, the program goes to the internet through a separate encoder and a return TV shows what is on air.',
    chapter: 'Television',
    notes: [
      'There are 4 candidates, each with a wired microphone and an earpiece feed. The return helps them hear the moderator and their own voice.',
      'The audio console needs at least 4 microphone channels and an auxiliary output for the headphone amplifier.',
      'The CG shows name and party. Its HDMI output goes into a capture input on the switcher computer.',
      'A return TV facing the candidates shows the program. It must receive the switcher output, not a loose camera.',
      'The program goes to the internet through a separate encoder. The switcher computer must not have a direct path to the internet.',
      'The control room has 3 outlets and the studio has 4, plus the internet point. That is 11 devices plugged in: two power strips in the control room, never daisy-chained.',
      'The station has budgeted $ 7,000 for the debate. Crew and the encoder weigh on the budget.'
    ],
    rundown: [
      ['20:00', 'Opening', 'Ident and candidate introductions, with name and party CG.'],
      ['20:05', 'Rules', 'The host explains the blocks. All 4 candidates already have microphones and earpieces.'],
      ['20:10', 'First block', 'Moderator questions and answers. The operator cuts between shots and opens the microphone of whoever is speaking.'],
      ['21:00', 'Break', 'CG with each block’s time and short replays.'],
      ['21:10', 'Final blocks', 'Closing remarks from each candidate.'],
      ['22:00', 'Closing', 'Thank-yous and off air.']
    ]
  },
  'f11-formatura': {
    title: 'Phase 11 · Graduation at the theater',
    client: 'São Rafael College · commencement ceremony',
    summary: 'A 2h30 commencement at the city theater, with 60 graduates and families in the audience. The theater’s own crew runs sound for the speeches and band; the production company brings the cameras, switcher, stream and an audio recording of the name readings.',
    chapter: 'Social and corporate events',
    notes: [
      'The theater has its own sound tech: speeches, the anthem and the band already come mixed from the PA console. Ask for the auxiliary output on XLR instead of miking the stage again.',
      'Applause and family reactions are part of the ceremony: an ambience microphone aimed at the audience avoids a silent stream.',
      'The camera at the back of the theater and the audience camera are more than 25 m from the house mix. HDMI will not carry a signal that far: run SDI to the control position.',
      'The college wants an audio recording of the ceremony to check the name readings. It stays off the live path: if the stream drops, the recording continues.',
      'The MC monitors the program on an earpiece, so she doesn’t talk over what is already on air.',
      'Power: 3 outlets near the house mix and 4 at the front of the stage, plus the wired internet point. Each device draws power from the nearest side.',
      'The college has budgeted $ 4,950 for the ceremony. Whatever remains after equipment, cables and crew is the production company’s profit.'
    ],
    rundown: [
      ['19:00', 'Opening', 'Anthem and opening remarks from the MC, with audio from the theater PA.'],
      ['19:15', 'Graduates enter', 'The 60 graduates file in through the audience. The camera at the back of the theater covers the aisle.'],
      ['19:40', 'Diploma presentation', 'Each name is called on the ceremony microphone. The operator alternates between the stage shot and the audience shot.'],
      ['20:30', 'Valedictorian speech', 'The speaker talks at the podium for about 15 minutes, under family applause.'],
      ['21:00', 'Band and closing', 'Live band on stage, the oath and the closing slate.'],
      ['21:30', 'Off air', 'The stream ends and the reference recording is closed.']
    ]
  },
  'f12-leilao': {
    title: 'Phase 12 · Live auction',
    client: 'Regional Auction House · cattle and machinery auction',
    summary: 'A four-hour auction in a hall with 80 buyers, streamed to online bidders. The auctioneer walks the hall with a wireless microphone, the support desk checks the lots and the audience must hear everything through the PA. The CG shows the lot and the current bid.',
    chapter: 'Small productions',
    notes: [
      'The auctioneer doesn’t stay put: a handheld wireless microphone for him and another for the support desk, which checks the lots and answers the audience.',
      'People in the hall must hear the auctioneer through the PA speakers. The audio console sends the mix to the broadcast and also to an active speaker.',
      'The audience reacts constantly, and online viewers need to hear the bids and applause: an ambience microphone aimed at the audience.',
      'The CG is the source for the lot number and current bid. Its HDMI output enters the switcher as one more video source.',
      'The hall is small: both cameras are a few meters from the control position and run on HDMI. No SDI or converter needed.',
      'The venue provides 3 outlets and one wired internet point. Many devices run at the same time: plan the power strips.',
      'The auction house pays $ 5,400 for the event. Whatever remains after equipment, cables and crew is the production company’s profit.'
    ],
    rundown: [
      ['09:00', 'Opening', 'Slate with the auction house name and the bidding rules.'],
      ['09:05', 'First lot', 'The auctioneer presents the animal, walks the hall and calls for bids. The CG brings the lot number and amount.'],
      ['09:30', 'Bids from the room', 'Buyers in the hall raise their hands and respond; the ambience microphone picks up voices and applause.'],
      ['12:00', 'Break', 'CG with a summary of lots sold and the expected return time.'],
      ['12:20', 'Final lots', 'The support desk checks documents while the auctioneer speeds up the bidding.'],
      ['13:00', 'Closing', 'Thank-you slate and off air.']
    ]
  },
  'f13-casamento': {
    title: 'Phase 13 · Garden wedding',
    client: 'Almeida family · wedding ceremony',
    summary: 'A 1h30 garden ceremony for 60 guests, streamed to family who could not travel. Two newlyweds with lavaliers, the officiant with a handheld microphone, audience applause and an audio recording of the vows separate from the live stream.',
    chapter: 'Social and corporate events',
    notes: [
      'The lavalier has no transmitter of its own: it plugs into a beltpack, which sends the audio over RF to the receiver. Without the beltpack, the lavalier never reaches the console.',
      'The officiant uses a wireless handheld microphone. He and the couple’s beltpacks can share channels on the same 4-channel receiver.',
      'Every transmitter needs its own battery. Bring spares: the ceremony will not stop for a battery change.',
      'Guests applaud and react throughout the ceremony. An ambience microphone aimed at the audience avoids a silent stream at the key moments.',
      'The family asked for an audio recording separate from the stream, to keep the vows. Record the console mix, off the broadcast path.',
      'The garden is small: the cameras are near the control position and run on HDMI. The venue provides 3 outlets and one internet point.',
      'The family has budgeted $ 4,700 for the ceremony. Equipment, cables and crew must fit the budget.'
    ],
    rundown: [
      ['16:00', 'Opening', 'Slate with the couple’s names and a countdown.'],
      ['16:05', 'Couple enters', 'The back camera covers the aisle; the altar camera follows the couple.'],
      ['16:15', 'Vows', 'The couple speak on lavaliers. The officiant leads the ceremony with a handheld microphone.'],
      ['16:45', 'Rings and applause', 'The audience reacts; the ambience microphone captures the applause and the garden atmosphere.'],
      ['17:15', 'Closing', 'The couple leaves, greetings and closing slate.'],
      ['17:30', 'End of stream', 'The stream ends and the audio recording is closed for reference.']
    ]
  },
  'f14-entrevista': {
    title: 'Phase 14 · Studio interview',
    client: 'News channel · studio interview',
    summary: 'A 45-minute interview in a small studio, with host and guest seated face to face. Two cameras, one lavalier on each and the program returning to the host’s ear through IFB: he must hear the guest and his own voice without taking his eyes off the camera mark.',
    chapter: 'Fundamentals',
    notes: [
      'A lavalier doesn’t transmit on its own: each one plugs into a beltpack, which sends the audio over RF to the 4-channel receiver.',
      'The host monitors the program through IFB: the console sends an auxiliary output to the IFB station and he wears the beltpack receiver in his ear. That way he knows when the package has ended without looking at the control room.',
      'The console has only two XLR outputs and the program must go to the switcher and the IFB at the same time: the audio distributor solves it without swapping cables mid-interview.',
      'The studio provides 3 outlets and one wired internet point. That is 8 devices plugged in: two power strips handle it.',
      'The channel pays $ 5,200 for the interview. Whatever remains after equipment, cables and crew is the production company’s profit.'
    ],
    rundown: [
      ['20:00', 'Opening slate', 'Program ident and the guest’s name, running from the switcher.'],
      ['20:01', 'Host opens', 'Welcome with the guest already seated, lavalier clipped to the shirt.'],
      ['20:03', 'Interview', 'Questions and answers in the same set, alternating between the host shot and the guest shot.'],
      ['20:30', 'Package', 'A recorded video enters the switcher while both follow it on the return feed.'],
      ['20:44', 'Closing', 'Goodbyes, closing slate and off air.']
    ]
  },
  'f15-podcast-4': {
    title: 'Phase 15 · Four-person podcast',
    client: 'PodCasters Network · weekly recording',
    summary: 'A 1h30 weekly podcast with four people around the table. Each participant has their own microphone and headphone feed; the conversation is covered by two cameras and recorded in audio separately from the live stream, for the show archive.',
    chapter: 'Small productions',
    notes: [
      'Four people talking at once: each one needs their own microphone and stand, with no shared channel.',
      'The return must reach all four headphones: the console sends an auxiliary output to the rack headphone amplifier, which feeds all four. It is the same mix for everyone; different mixes need a console with more auxiliaries.',
      'The audio recording is separate from the stream: the console sends an output to the recorder, off the broadcast path.',
      'Two cameras are enough for the format: a wide table shot and a close-up of whoever is speaking, one tripod each.',
      'The studio provides 3 outlets and one wired internet point. That is 8 devices plugged in: two power strips handle it.',
      'The network pays $ 5,600 for the episode. Equipment, cables and crew must fit the budget.'
    ],
    rundown: [
      ['19:00', 'Opening slate', 'Program ident and the episode segment.'],
      ['19:02', 'Participant introductions', 'Each introduces themselves on their own microphone; the switcher opens on the wide shot and closes on whoever speaks.'],
      ['19:10', 'Main segment', 'A forty-minute conversation, with four channels open at once.'],
      ['20:00', 'Messages and sponsor', 'Read of the sponsors, with the wide table shot on air.'],
      ['20:20', 'Closing', 'Goodbyes and closing slate; the audio recording is closed for reference.']
    ]
  },
  'f16-congresso': {
    title: 'Phase 16 · Conference with multiple monitor feeds',
    client: 'Horizonte Institute · annual conference',
    summary: 'A three-hour plenary in an auditorium with the stage 20 meters from the control position. Three stage microphones (podium and two handhelds), a reacting audience, two stage monitors for the speakers, in-ear for the presenter and the auditorium PA for the audience. The back camera is far away and runs on SDI; the stage camera runs on HDMI.',
    chapter: 'Social and corporate events',
    notes: [
      'The stage is 20 m from the control position. The stagebox collects the stage microphones and runs a single cable to the console, instead of pulling one XLR per microphone down the aisle.',
      'The digital console has four outputs: the first goes to the switcher, the second to the distributor feeding the two stage monitors and the in-ear transmitter, and the third to the auditorium PA.',
      'A monitor feed is not the PA: the speakers facing the stage exist so the speakers can hear themselves; the audience hears through the PA speakers, which take another console output.',
      'The camera at the back of the audience is more than 20 m away: HDMI will not reach. Run SDI to the control position and use a switcher that accepts SDI and HDMI.',
      'The auditorium provides 3 outlets at the control position and 4 on stage, plus the wired internet point. One power strip on each side covers the extra devices.',
      'The institute pays $ 7,200 for the conference. Equipment, cables and crew must fit the budget.'
    ],
    rundown: [
      ['08:00', 'Opening', 'Conference slate and a call to the plenary.'],
      ['08:10', 'Opening keynote', 'The speaker talks at the podium and walks the stage with a handheld microphone.'],
      ['09:00', 'Panel', 'Three guests on stage; the operator alternates between the wide shot and the close-up of whoever speaks.'],
      ['10:30', 'Audience questions', 'The ambience microphone picks up questions and applause; the monitor feed helps the people on stage hear the room.'],
      ['11:00', 'Closing', 'Thank-yous, closing slate and off air.']
    ]
  },
  'f17-volei': {
    title: 'Phase 17 · Volleyball in the gym',
    client: 'Countryside Volleyball League',
    summary: 'A volleyball final in the municipal gym, with 3 cameras, commentary, crowd noise, replay and a TV at the officials’ table showing the program.',
    chapter: 'Sports',
    notes: [
      'Two cameras are across the court, more than 25 m from the house mix: use SDI.',
      'Commentary is wireless; the crowd needs an ambience microphone.',
      'Replay takes one camera over SDI and sends the play back to the switcher.',
      'The officials’ TV must show the program, not a loose camera.',
      'The league pays $ 4,500 for the broadcast.'
    ],
    rundown: [
      ['19:00', 'Opening', 'Team introductions and league slate.'],
      ['19:10', 'First set', 'Commentary, crowd and three cameras: wide, follow and serve.'],
      ['19:40', 'Break', 'Replay of the best rallies and a quick interview.'],
      ['19:50', 'Final sets', 'Replay on decisive points and the officials’ TV on the program.'],
      ['21:00', 'Awards', 'Trophy presentation and closing.']
    ]
  },
  'f18-basquete': {
    title: 'Phase 18 · Basketball with a scoreboard',
    client: 'Horizonte Basketball Club',
    summary: 'A basketball game with 4 cameras, two commentators, crowd noise, replay, scoreboard in the CG and an encoder separate from the switcher.',
    chapter: 'Sports',
    notes: [
      'There are 4 cameras: wide, follow, basket and bench. At least two are far from the house mix.',
      'Two commentators use wireless microphones; the crowd needs ambience.',
      'The CG shows the score and player names; its HDMI output goes into a capture input on the switcher.',
      'The program goes to the internet through a separate encoder. The switcher is not connected directly to the internet.',
      'The gym has 3 outlets at the house mix and 4 along the sideline; use two power strips at the house mix.',
      'The club pays $ 6,500 for the broadcast.'
    ],
    rundown: [
      ['20:00', 'Opening', 'Club slate and team introductions.'],
      ['20:10', 'First quarter', 'Two-person commentary, crowd and four cameras.'],
      ['20:35', 'Break', 'Replay of the best plays and the score on the CG.'],
      ['20:45', 'Final quarters', 'Replay and score throughout the broadcast.'],
      ['22:00', 'Closing', 'Player of the game, interview and closing slate.']
    ]
  },
  'f19-futebol': {
    title: 'Phase 19 · Regional soccer final',
    client: 'Regional Football Federation',
    summary: 'A final on an open field: 4 cameras, 3 of them away from the house mix, commentary, crowd, replay, CG, a separate encoder and a 4G modem as backup link.',
    chapter: 'Sports',
    notes: [
      'Three cameras are across the field, more than 30 m from the house mix: SDI is mandatory.',
      'Commentary is wireless; the crowd needs ambience.',
      'The CG shows the score and cards. The encoder stays separate from the switcher.',
      'The 4G modem is the backup link: the engine validates that two internet sources are present, not automatic failover.',
      'The field has 4 outlets along the sideline and 3 at the house mix. Two power strips cover the control position.',
      'The federation pays $ 7,500 for the final.'
    ],
    rundown: [
      ['15:00', 'Opening', 'Federation slate and team walkout.'],
      ['15:10', 'First half', 'Four cameras, commentary and crowd.'],
      ['15:55', 'Halftime', 'Replay of the plays and stats on the CG.'],
      ['16:10', 'Second half', 'Replay, CG and sideline coverage.'],
      ['17:00', 'Awards', 'Trophy presentation and closing.']
    ]
  },
  'f20-kart': {
    title: 'Phase 20 · Kart race at the circuit',
    client: 'Veloz Circuit',
    summary: 'An outdoor kart race with 2 cameras, a wireless reporter, engine sound, a monitor and a backup 4G link.',
    chapter: 'Sports',
    notes: [
      'The corner camera is more than 30 m from the house mix: use SDI.',
      'The reporter uses a wireless microphone; the engines are the ambience.',
      'The 4G modem is the backup link. The engine validates that it is present, not failover.',
      'The circuit has 3 outlets at the control position and 4 in the podium area.',
      'The client pays $ 4,200 for the race.'
    ],
    rundown: [
      ['10:00', 'Practice', 'Wide camera and corner camera; reporter on the grid.'],
      ['10:30', 'Start', 'Commentary, engines and race coverage.'],
      ['11:00', 'Final', 'Last laps, podium and interviews.'],
      ['11:30', 'Closing', 'Slate and off air.']
    ]
  },
  'c1-esports': {
    title: 'C1 · Esports with game feed and POV',
    client: 'Esports league · final streamed from the arena',
    summary: 'A two-hour esports final. The game comes from a laptop over HDMI, a POV camera captures the player and a wide camera shows the arena; both casters wear headsets and need to hear the game in their return feed.',
    chapter: 'Sports'
  },
  'c2-aula-magna': {
    title: 'C2 · Inaugural lecture with screen and slides',
    client: 'São Bento University · semester opening lecture',
    summary: 'A two-hour inaugural lecture in the auditorium, with the speaker on stage and 200 students in the audience. The slides must appear on the big screen and in the stream, the audience must hear through the PA and a PTZ camera follows the questions.',
    chapter: 'Social and corporate events'
  },
  'c3-feira-negocios': {
    title: 'C3 · Trade show in the pavilion',
    client: 'Expo Regional Trade Fair · business stage',
    summary: 'A four-hour trade show in a pavilion. Two presenters walk the stage with wireless microphones, the screen runs the exhibitors’ institutional video and the audience must hear everything through the PA with a subwoofer.',
    chapter: 'Social and corporate events'
  },
  'c4-show-acustico': {
    title: 'C4 · Acoustic show with PA and recorder',
    client: 'Villa Acústica venue · voice and guitar night',
    summary: 'A two-hour acoustic show in a small venue: two vocalists, one acoustic guitar, an audience and stage monitors. The console sends the program to the stream, the PA to the audience, two monitors to the musicians and an audio recording separate from the broadcast.',
    chapter: 'Music and entertainment'
  },
  'c5-podcast-plateia': {
    title: 'C5 · Live podcast with an audience',
    client: 'PodCasters Network · episode recorded with a live audience',
    summary: 'A two-hour live podcast episode with three hosts and a guest in front of 40 people. Each participant has a microphone and a headphone feed, the audience listens through the PA and the episode audio is recorded separately from the stream.',
    chapter: 'Small productions'
  },
  'c6-treinamento-encoder': {
    title: 'C6 · Corporate training with a separate encoder',
    client: 'Andrade Group · leadership training',
    summary: 'A three-hour training session for 60 managers, with two instructors on stage and a guest panel. The program reaches the internet through an encoder separate from the switcher, the presentation comes in over SDI and the training audio is recorded for HR.',
    chapter: 'Social and corporate events'
  },
  'c7-telejornal-gc': {
    title: 'C7 · Newscast with CG, playback and teleprompter',
    client: 'Regional station · midday newscast',
    summary: 'A one-hour live newscast with an anchor in the studio and a guest on the couch. Two cameras, CG with name and title, a playback server for the packages and a teleprompter on the lens. The program leaves the switcher for a separate encoder.',
    chapter: 'Television'
  },
  'c8-festival-led': {
    title: 'C8 · Festival with LED wall, PA and monitors',
    client: 'Summer Festival production company · main stage',
    summary: 'A festival night with three hours of bands on the main stage. The program goes to the internet and to an LED wall behind the stage, the audience hears through two active speakers and a subwoofer, and the musicians have two stage monitors. The cameras are far away and run on SDI.',
    chapter: 'Music and entertainment'
  },
  'c9-movel-esportiva': {
    title: 'C9 · Sports mobile unit with replay and CG',
    client: 'Sports broadcaster · game broadcast from the mobile unit',
    summary: 'A two-hour game broadcast from a mobile unit at the stadium. Three SDI cameras, wireless commentary, crowd sound, replay of the plays and a scoreboard CG. The program goes to the internet through a separate encoder.',
    chapter: 'Sports'
  },
  'c10-externa-4g': {
    title: 'C10 · Outdoor live stream over 4G',
    client: 'Sports brand · outdoor activation',
    summary: 'A two-hour brand activation in a public square, with no venue network. The production brings a generator for power and streams only over the 4G modem. Two cameras, a laptop with the brand slate, a presenter on lavalier and the crowd in ambience.',
    chapter: 'Small productions'
  },
  'c11-formatura-telao': {
    title: 'C11 · Graduation with screen and remote camera',
    client: 'São Rafael College · commencement at the theater',
    summary: 'A 2h30 graduation at the theater, with families in the audience. The theater’s crew already mixes the speeches on the PA console; the production company brings three cameras, one of them far away on SDI, a projector for the screen with the program and an audio recording separate from the stream.',
    chapter: 'Social and corporate events'
  },
  'c12-podcast-ifb': {
    title: 'C12 · Studio podcast with IFB and recording',
    client: 'PodCasters Channel · episode with a guest',
    summary: 'A 1h30 podcast episode with a host, a guest and a producer at the table. Two cameras, three microphones, an IFB return in the host’s ear, headphones for the other two and an audio recording separate from the stream.',
    chapter: 'Small productions'
  },
  'c13-documentario-campo': {
    title: 'C13 · Documentary and field interview',
    client: 'Olhar Nômade production company · field documentary',
    summary: 'A documentary shoot day in a rural community: a seated interview and walks with the subject. Two small cameras, one mirrorless on a gimbal, a shotgun microphone on the porch, a field monitor and a backup recording from the main camera. The crew travels light: switching and streaming come from a production laptop.',
    chapter: 'Television'
  },
  'c14-cozinha-ao-vivo': {
    title: 'C14 · Live cooking with an overhead camera',
    client: 'Sabor em Casa channel · live show',
    summary: 'A 1h30 cooking show, live from the studio kitchen. A PTZ camera on the wide shot, a mirrorless on the plated dish and a suspended POV on the slider looking at the counter. The chef and the guest wear lavalier and headset, the shotgun picks up the pan, and the show runs recipes from the playback server with the CG showing the dish name.',
    chapter: 'Television'
  },
  'c15-arena-esports-2': {
    title: 'C15 · Esports arena with replay and big screen',
    client: 'Nexus League · in-person final',
    summary: 'An in-person esports final in an arena, with four gaming computers at the players’ desk, two casters and a POV camera on the crowd screen. The switcher takes the game feeds over HDMI and the cameras over SDI, records the play on the replay server, shows the score in the CG and sends the program to the LED wall and the stream. The crew uses intercom and tally.',
    chapter: 'Sports'
  },
  'c16-congresso-hibrido': {
    title: 'C16 · Hybrid conference with a remote speaker',
    client: 'Innovation Federation · hybrid plenary',
    summary: 'A three-hour plenary with half the audience in the auditorium and a remote speaker joining by video. The back camera runs on SDI, the PTZ covers the stage, the decoder returns the remote speaker over HDMI and the laptop runs the slides. The stagebox collects the stage microphones, the auditorium PA uses active speakers with a link and the audio recording stays separate from the stream.',
    chapter: 'Social and corporate events'
  },
  'c17-casamento-externo': {
    title: 'C17 · Outdoor wedding with its own power',
    client: 'Albuquerque family · country ceremony',
    summary: 'An outdoor wedding ceremony at dusk on a farm with no outlets and no network. The production brings a generator with 8 outlets, a bonding modem for the stream and three cameras: a cinema camera at the altar, a mirrorless on the side and a POV in the aisle. The couple and officiant wear lavaliers, the shotgun picks up the vows and ambience captures the applause; the PA plays for the guests and the audio is recorded separately.',
    chapter: 'Social and corporate events'
  },
  'c18-comedia-clube': {
    title: 'C18 · Comedy show with screen and matrix',
    client: 'Clube do Riso · stand-up night',
    summary: 'A two-hour stand-up night in a packed club. Three SDI cameras cover the stage, the audience and the comedian’s close-up; the playback server opens the show, the CG credits each guest and an HDMI matrix sends the program to the club screen and the encoder. The broadcast camera records in parallel, and the audio has lavalier, the host’s wireless microphone, shotgun and ambience.',
    chapter: 'Music and entertainment'
  },
  'c19-telemedicina': {
    title: 'C19 · Telemedicine with a remote consultation',
    client: 'Municipal health clinic · consultation with a remote specialist',
    summary: 'A two-hour telemedicine consultation between a health clinic and a specialist working from another city. Two cameras show the patient and the exam, the doctor appears in a video call on the laptop, and the room TV mirrors that call so the patient can follow. The program goes to the internet through a separate encoder.',
    chapter: 'Small productions'
  },
  'c20-aula-remota': {
    title: 'C20 · Remote class with two cameras',
    client: 'State school · hybrid class for the evening group',
    summary: 'A 1h30 hybrid class in the science room. The teacher speaks through a headset and a fixed camera shows the room; the second camera, a POV, closes in on the bench experiment. The projection computer runs the slides on the screen and also feeds the switcher, and the teacher hears the remote class through a return earpiece.',
    chapter: 'Small productions'
  },
  'c21-leilao-arte': {
    title: 'C21 · Art auction with two destinations',
    client: 'Auction house · contemporary art sale',
    summary: 'A three-hour art auction with an audience in the room and online bids. Two cameras show the auctioneer and the detail of the work, the CG brings the lot and bid, and the program has two destinations: the LED wall behind the podium and the stream. A playback server runs the work cards.',
    chapter: 'Social and corporate events'
  },
  'c22-desfile-moda': {
    title: 'C22 · Fashion show with LED and playback',
    client: 'Fashion week · summer collection show',
    summary: 'A two-hour runway show with an LED wall in the background. The cinema camera catches the clothing detail and the PTZ follows the runway; the playback server runs the sponsor idents on the LED. The audience hears through two active speakers and a subwoofer, and the presenter wears a lavalier.',
    chapter: 'Music and entertainment'
  },
  'c23-feira-agro': {
    title: 'C23 · Agricultural fair with PA and outdoor feed',
    client: 'Regional agricultural fair · outdoor pavilion stage',
    summary: 'The opening of the agricultural fair outdoors, with three hours of stage and streaming. The venue has no outlets or network: the production brings a generator and a 4G modem. A broadcast camera stands far away at the top of the pavilion and runs on SDI; a PTZ covers the stage. The PA has two speakers and a subwoofer, and the LED wall shows the program.',
    chapter: 'Social and corporate events'
  },
  'c24-culto-natal': {
    title: 'C24 · Christmas service with choir and screen',
    client: 'São José Parish · Christmas service with choir',
    summary: 'A two-hour Christmas service with a 30-voice choir and a nativity scene at the altar. Three cameras show the choir, the nativity and the nave; the sanctuary screen displays the program and the parish PA feed already arrives mixed. Two shotguns capture the choir, a lavalier sits with the soloist and an ambience microphone picks up the congregation.',
    chapter: 'Music and entertainment'
  },
  'c25-final-campeonato': {
    title: 'C25 · Championship final with replay and four cameras',
    client: 'National Futsal Federation · final in the capital’s gym',
    summary: 'A two-hour futsal final in the gym, with four cameras, two-angle replay, score and stats in the CG, wireless commentary, crowd sound and a courtside microphone. The program goes to the internet through a separate encoder and is recorded as a backup.',
    chapter: 'Sports'
  },
  'c26-festival-inverno': {
    title: 'C26 · Winter festival with in-ear monitors',
    client: 'Noite Branca production company · indoor winter festival',
    summary: 'A four-hour indoor festival with three bands on the main stage. The program goes to the internet and the LED wall, the audience hears through two linked active speakers and a subwoofer, and the musicians use in-ear monitors instead of stage wedges.',
    chapter: 'Music and entertainment'
  },
  'c27-opera-legendas': {
    title: 'C27 · Opera at the theater with subtitles',
    client: 'Municipal Theater · opera season',
    summary: 'A three-hour opera broadcast from the municipal theater. Two cameras, Portuguese subtitles on the screen and on a stage TV, audio already mixed by the theater’s PA console, a shotgun on the soloist, audience ambience and an audio recording separate from the stream.',
    chapter: 'Music and entertainment'
  },
  'c28-apuracao-eleitoral': {
    title: 'C28 · Election results night with CG and data',
    client: 'Public broadcaster · results night',
    summary: 'A six-hour election results night in a TV studio. Three cameras, a data CG with state-by-state results, playback of maps and packages, four voice sources, two control-room monitors, tally, intercom, genlock and a backup recording of the program.',
    chapter: 'Television'
  },
  'c29-formatura-militar': {
    title: 'C29 · Outdoor military graduation',
    client: 'Military Academy · graduation ceremony',
    summary: 'A three-hour graduation ceremony in the academy courtyard, with no outlets on site. A generator powers the entire production. Two SDI cameras, a projector for the families, audio from the podium, the commander and the band, PA for the courtyard and a recording of the program.',
    chapter: 'Social and corporate events'
  },
  'c30-final-esportiva': {
    title: 'C30 · Grand sports final with redundant link',
    client: 'National League · grand final at the arena',
    summary: 'The season’s grand final, with three hours of play in the arena. Four cameras, four-channel replay, score and stats CG, five audio sources, a return feed for the commentator, tally, intercom, genlock and a redundant internet link with bonding.',
    chapter: 'Sports'
  },
  'c31-estudio-ptz-remoto': {
    title: 'C31 · Remote studio with PTZ, NDI and PoE',
    client: 'Regional network · remote studio newscast',
    summary: 'A one-hour newscast in a remote studio set up in a commercial room. One NDI PTZ camera powered by PoE, video over the network to an NDI to HDMI decoder, switching on an SDI mixer, a separate encoder for the internet and a second backup link. Pan/tilt/zoom control and tally stay separate from the program.',
    chapter: 'Television'
  }
};
export default PHASES_EN;
