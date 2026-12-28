# All practices: their names, texts, pictures and groups. The app and the old window (picker.ps1) both use this. Needs $root and $Maps.
$ours = [ordered]@{ room = 'Practice room'; warm = 'Daily warm-up'; lane = 'Orb lane'; duel = '1v1 lane'; pop = 'Orb doors'; wave = 'Endless waves'; save = 'Save a bullet'; aim = 'Aim'
  dodge = 'Dodge school'; parry = 'Parry'; trick = 'Fake punches'; combo = 'Hero combos'; fight = 'Fight or run?'; escape = 'Escape'
  move = 'Movement school'; tour = 'Map tour'; farm = 'Farm route'; push = 'Pushing'; urn = 'Urn run'; shop = 'Shopping'
  stay = 'One more building?'; team = 'Team fight'; back = 'Back for the wave'; chase = 'Finish or let go?'; hold = 'Hold your Guardian'; missing = 'Who is missing?'; items = 'Use your items'; boss = 'Mid Boss: now?'; ride = 'Zipline'; looks = 'See the popups' }
$pictures = @{ warm = 'warm'; lane = 'orb-lane'; duel = 'duel'; pop = 'doors'; wave = 'wave'; save = 'save'; aim = 'aim'; parry = 'parry'; combo = 'combo'; move = 'movement'; dodge = 'dodge'; trick = 'trick'; fight = 'fight'; escape = 'escape'; tour = 'tour'; farm = 'farm'; push = 'push'; urn = 'urn'; shop = 'shop'; stay = 'stay'; team = 'team'; back = 'backlane'; chase = 'chase'; hold = 'hold'; missing = 'missing'; items = 'items'; boss = 'boss'; ride = 'ride'; looks = 'missing' }

# Pictures come from each map's own page, once, and are kept. No picture is fine too.
function Get-MapPicture($m) {
  $file = "$root\assets\maps\$($m.Map).jpg"
  if (-not (Test-Path $file) -and $m.Image -like 'https://images.gamebanana.com/*') {
    try {
      [void][IO.Directory]::CreateDirectory((Split-Path $file)); [Net.ServicePointManager]::SecurityProtocol = 'Tls12'
      Invoke-WebRequest $m.Image -OutFile $file -TimeoutSec 5 -UseBasicParsing
    } catch { Remove-Item $file -ErrorAction SilentlyContinue }
  }
  if (Test-Path $file) { $file }
}
$what = @{ room = 'Everything in one place. Switch without closing the game.'; warm = 'Doors, aim, parry and two laps of the timed run. About 5 minutes.'; lane = 'An endless 2v2 lane that counts your orbs and denies.'
  duel = 'The same lane, just you against one bot.'; pop = 'Doors drop open and orbs come up. Shoot them fast.'; wave = 'Learn where to stand. Soldiers keep coming, and it tells you why you missed an orb.'; save = 'Keep bullets for the orbs. Protect your green ones, then take the orange. Four steps.'; aim = 'One minute on a target that dodges and jumps.'
  dodge = 'An enemy uses one big ability on you, at an odd moment. Ten turns.'; parry = 'A big hero swings at you at odd moments. Ten punches.'; trick = 'Trick a bot into wasting its parry, then hit it.'; combo = 'A simple combo for your hero, step by step.'
  fight = 'See who is there and how they are doing. Fight, or get out?'; escape = 'Low health, and somebody is behind you. Get home.'; move = 'Every move, one at a time, with a timing bar. Then a timed run.'; tour = 'Find eight places on the map.'
  farm = 'Three minutes of jungle camps and boxes. How many souls?'; push = 'Take a Guardian and a Walker with your waves.'; urn = 'Carry the urn across the map while somebody hunts you.'; shop = 'What is killing you, and which item helps? Ten questions.'
  stay = 'Their Guardian fell. Take the Walker too, or go home?'; team = 'Short fights with friends. Shoot the weak one, help the others, and know when to leave.'; back = 'Take a camp or shop between two waves, and be back when the soldiers meet.'; chase = 'Somebody runs home hurt. Finish them, or stop in time.'; hold = 'They push your Guardian. Keep it standing for two and a half minutes.'; missing = 'One enemy left your lane. Get back to your Guardian before they come from the side.'; items = 'You get four items. Something happens: press the one that helps.'; boss = 'Is this the moment for the Mid Boss? Beat it, punch the crystals and get out alive, or leave it.'; ride = 'Ride the zipline and drop off at the green light.'; looks = 'Every popup at once, with a number. They stay, so take your time.' }
$scenes = @{ room = 'hideout'; warm = 'skyline'; lane = 'plaza'; duel = 'amber'; pop = 'slums'; wave = 'plaza'; save = 'slums'; aim = 'street'; dodge = 'blue'; parry = 'amber'; trick = 'square'; combo = 'heroes'; fight = 'street'; escape = 'gothic'; move = 'skyline'; tour = 'gothic'; farm = 'slums'; push = 'square'; urn = 'blue'; shop = 'square'; stay = 'square'; team = 'street'; back = 'plaza'; chase = 'amber'; hold = 'plaza'; missing = 'gothic'; items = 'heroes'; boss = 'blue'; ride = 'skyline'; looks = 'gothic' }
$drawings = @{ room = 'door'; move = 'move' } # the rest have the name of the practice, or the one in $pictures
$groups = [ordered]@{ 'START HERE' = 'room', 'warm', 'move', 'looks'; 'LANE' = 'lane', 'duel', 'pop', 'wave', 'save', 'back', 'hold'; 'FIGHTING' = 'aim', 'combo', 'parry', 'trick', 'dodge', 'escape', 'team'; 'GOOD CHOICES' = 'fight', 'stay', 'chase', 'missing', 'boss'; 'MAP AND ITEMS' = 'tour', 'ride', 'farm', 'push', 'urn', 'shop', 'items'; 'MY MAPS' = @($Maps | ForEach-Object Map) }
