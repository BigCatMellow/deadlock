/* ZIP 7 approved design: tools, home, learn, and existing profile/card refinements.
   UI only; uses manifest-verified repository art and original app data/actions. */
(() => {
  'use strict';
  const $id=id=>document.getElementById(id);
  const make=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;n.dataset.fx='zip7';return n};
  const btn=(text,fn,cls)=>{const b=make('button',cls,text);b.type='button';b.onclick=fn;return b};
  const local={"ability:abrams:siphonlife":"../docs/wiki/art/game/abilities/abrams/1-siphon-life.png","ability:abrams:shouldercharge":"../docs/wiki/art/game/abilities/abrams/2-shoulder-charge.png","ability:abrams:infernalresilience":"../docs/wiki/art/game/abilities/abrams/3-infernal-resilience.png","ability:abrams:seismicimpact":"../docs/wiki/art/game/abilities/abrams/4-seismic-impact.png","ability:apollo:disengagingsigil":"../docs/wiki/art/game/abilities/apollo/1-disengaging-sigil.png","ability:apollo:riposte":"../docs/wiki/art/game/abilities/apollo/2-riposte.png","ability:apollo:flawlessadvance":"../docs/wiki/art/game/abilities/apollo/3-flawless-advance.png","ability:apollo:itanilosahn":"../docs/wiki/art/game/abilities/apollo/4-itani-lo-sahn.png","ability:baba:threadsap":"../docs/wiki/art/game/abilities/baba/1-threadsap.png","ability:baba:grannylonglegs":"../docs/wiki/art/game/abilities/baba/2-granny-long-legs.png","ability:baba:babasbrew":"../docs/wiki/art/game/abilities/baba/3-baba-s-brew.png","ability:baba:feedthebirds":"../docs/wiki/art/game/abilities/baba/4-feed-the-birds.png","ability:bebop:explodinguppercut":"../docs/wiki/art/game/abilities/bebop/1-exploding-uppercut.png","ability:bebop:stickybomb":"../docs/wiki/art/game/abilities/bebop/2-sticky-bomb.png","ability:bebop:grapplearm":"../docs/wiki/art/game/abilities/bebop/3-grapple-arm.png","ability:bebop:hyperbeam":"../docs/wiki/art/game/abilities/bebop/4-hyper-beam.png","ability:billy:bashdown":"../docs/wiki/art/game/abilities/billy/1-bashdown.png","ability:billy:risingram":"../docs/wiki/art/game/abilities/billy/2-rising-ram.png","ability:billy:blasted":"../docs/wiki/art/game/abilities/billy/3-blasted.png","ability:billy:chaingang":"../docs/wiki/art/game/abilities/billy/4-chain-gang.png","ability:calico:gloombombs":"../docs/wiki/art/game/abilities/calico/1-gloom-bombs.png","ability:calico:leapingslash":"../docs/wiki/art/game/abilities/calico/2-leaping-slash.png","ability:calico:ava":"../docs/wiki/art/game/abilities/calico/3-ava.png","ability:calico:returntoshadows":"../docs/wiki/art/game/abilities/calico/4-return-to-shadows.png","ability:celeste:lighteater":"../docs/wiki/art/game/abilities/celeste/1-light-eater.png","ability:celeste:dazzlingtrick":"../docs/wiki/art/game/abilities/celeste/2-dazzling-trick.png","ability:celeste:radiantdaggers":"../docs/wiki/art/game/abilities/celeste/3-radiant-daggers.png","ability:celeste:shiningwonder":"../docs/wiki/art/game/abilities/celeste/4-shining-wonder.png","ability:deadmandanny:strixsalvo":"../docs/wiki/art/game/abilities/deadman-danny/1-strix-salvo.png","ability:deadmandanny:chimeramk1":"../docs/wiki/art/game/abilities/deadman-danny/2-chimera-mk1.png","ability:deadmandanny:jettisonfuel":"../docs/wiki/art/game/abilities/deadman-danny/3-jettison-fuel.png","ability:deadmandanny:closethedeal":"../docs/wiki/art/game/abilities/deadman-danny/4-close-the-deal.png","ability:drifter:rend":"../docs/wiki/art/game/abilities/drifter/1-rend.png","ability:drifter:stalkersmark":"../docs/wiki/art/game/abilities/drifter/2-stalker-s-mark.png","ability:drifter:bloodscent":"../docs/wiki/art/game/abilities/drifter/3-bloodscent.png","ability:drifter:eternalnight":"../docs/wiki/art/game/abilities/drifter/4-eternal-night.png","ability:dynamo:kineticpulse":"../docs/wiki/art/game/abilities/dynamo/1-kinetic-pulse.png","ability:dynamo:quantumentanglement":"../docs/wiki/art/game/abilities/dynamo/2-quantum-entanglement.png","ability:dynamo:rejuvenatingaurora":"../docs/wiki/art/game/abilities/dynamo/3-rejuvenating-aurora.png","ability:dynamo:singularity":"../docs/wiki/art/game/abilities/dynamo/4-singularity.png","ability:graves:jarofdead":"../docs/wiki/art/game/abilities/graves/1-jar-of-dead.png","ability:graves:graspinghands":"../docs/wiki/art/game/abilities/graves/2-grasping-hands.png","ability:graves:essencetheft":"../docs/wiki/art/game/abilities/graves/3-essence-theft.png","ability:graves:borroweddecree":"../docs/wiki/art/game/abilities/graves/4-borrowed-decree.png","ability:greytalon:chargedshot":"../docs/wiki/art/game/abilities/grey-talon/1-charged-shot.png","ability:greytalon:rainofarrows":"../docs/wiki/art/game/abilities/grey-talon/2-rain-of-arrows.png","ability:greytalon:spiritsnare":"../docs/wiki/art/game/abilities/grey-talon/3-spirit-snare.png","ability:greytalon:guidedowl":"../docs/wiki/art/game/abilities/grey-talon/4-guided-owl.png","ability:haze:sleepdagger":"../docs/wiki/art/game/abilities/haze/1-sleep-dagger.png","ability:haze:smokebomb":"../docs/wiki/art/game/abilities/haze/2-smoke-bomb.png","ability:haze:fixation":"../docs/wiki/art/game/abilities/haze/3-fixation.png","ability:haze:bulletdance":"../docs/wiki/art/game/abilities/haze/4-bullet-dance.png","ability:holliday:powderkeg":"../docs/wiki/art/game/abilities/holliday/1-powder-keg.png","ability:holliday:bouncepad":"../docs/wiki/art/game/abilities/holliday/2-bounce-pad.png","ability:holliday:crackshot":"../docs/wiki/art/game/abilities/holliday/3-crackshot.png","ability:holliday:spiritlasso":"../docs/wiki/art/game/abilities/holliday/4-spirit-lasso.png","ability:infernus:napalm":"../docs/wiki/art/game/abilities/infernus/1-napalm.png","ability:infernus:flamedash":"../docs/wiki/art/game/abilities/infernus/2-flame-dash.png","ability:infernus:afterburn":"../docs/wiki/art/game/abilities/infernus/3-afterburn.png","ability:infernus:concussivecombustion":"../docs/wiki/art/game/abilities/infernus/4-concussive-combustion.png","ability:ivy:entanglingthorns":"../docs/wiki/art/game/abilities/ivy/1-entangling-thorns.png","ability:ivy:kudzuconnection":"../docs/wiki/art/game/abilities/ivy/2-kudzu-connection.png","ability:ivy:stoneform":"../docs/wiki/art/game/abilities/ivy/3-stone-form.png","ability:ivy:airdrop":"../docs/wiki/art/game/abilities/ivy/4-air-drop.png","ability:kelvin:frostgrenade":"../docs/wiki/art/game/abilities/kelvin/1-frost-grenade.png","ability:kelvin:icepath":"../docs/wiki/art/game/abilities/kelvin/2-ice-path.png","ability:kelvin:arcticbeam":"../docs/wiki/art/game/abilities/kelvin/3-arctic-beam.png","ability:kelvin:frozenshelter":"../docs/wiki/art/game/abilities/kelvin/4-frozen-shelter.png","ability:ladygeist:essencebomb":"../docs/wiki/art/game/abilities/lady-geist/1-essence-bomb.png","ability:ladygeist:lifedrain":"../docs/wiki/art/game/abilities/lady-geist/2-life-drain.png","ability:ladygeist:malice":"../docs/wiki/art/game/abilities/lady-geist/3-malice.png","ability:ladygeist:soulexchange":"../docs/wiki/art/game/abilities/lady-geist/4-soul-exchange.png","ability:lash:groundstrike":"../docs/wiki/art/game/abilities/lash/1-ground-strike.png","ability:lash:grapple":"../docs/wiki/art/game/abilities/lash/2-grapple.png","ability:lash:flog":"../docs/wiki/art/game/abilities/lash/3-flog.png","ability:lash:deathslam":"../docs/wiki/art/game/abilities/lash/4-death-slam.png","ability:mcginnis:miniturret":"../docs/wiki/art/game/abilities/mcginnis/1-mini-turret.png","ability:mcginnis:medicinalspecter":"../docs/wiki/art/game/abilities/mcginnis/2-medicinal-specter.png","ability:mcginnis:spectralwall":"../docs/wiki/art/game/abilities/mcginnis/3-spectral-wall.png","ability:mcginnis:heavybarrage":"../docs/wiki/art/game/abilities/mcginnis/4-heavy-barrage.png","ability:mina:rake":"../docs/wiki/art/game/abilities/mina/1-rake.png","ability:mina:sanguineretreat":"../docs/wiki/art/game/abilities/mina/2-sanguine-retreat.png","ability:mina:lovebites":"../docs/wiki/art/game/abilities/mina/3-love-bites.png","ability:mina:noxnostra":"../docs/wiki/art/game/abilities/mina/4-nox-nostra.png","ability:mirage:firescarabs":"../docs/wiki/art/game/abilities/mirage/1-fire-scarabs.png","ability:mirage:dustdevil":"../docs/wiki/art/game/abilities/mirage/2-dust-devil.png","ability:mirage:djinnsmark":"../docs/wiki/art/game/abilities/mirage/3-djinn-s-mark.png","ability:mirage:traveler":"../docs/wiki/art/game/abilities/mirage/4-traveler.png","ability:mokrill:scorn":"../docs/wiki/art/game/abilities/mo-krill/1-scorn.png","ability:mokrill:burrow":"../docs/wiki/art/game/abilities/mo-krill/2-burrow.png","ability:mokrill:sandblast":"../docs/wiki/art/game/abilities/mo-krill/3-sand-blast.png","ability:mokrill:combo":"../docs/wiki/art/game/abilities/mo-krill/4-combo.png","ability:nurseharrow:leechtherapy":"../docs/wiki/art/game/abilities/nurse-harrow/1-leech-therapy.png","ability:nurseharrow:wretchedvapors":"../docs/wiki/art/game/abilities/nurse-harrow/2-wretched-vapors.png","ability:nurseharrow:healingneedles":"../docs/wiki/art/game/abilities/nurse-harrow/3-healing-needles.png","ability:nurseharrow:lurkingterrors":"../docs/wiki/art/game/abilities/nurse-harrow/4-lurking-terrors.png","ability:paige:bookwyrm":"../docs/wiki/art/game/abilities/paige/1-bookwyrm.png","ability:paige:plotarmor":"../docs/wiki/art/game/abilities/paige/2-plot-armor.png","ability:paige:captivatingread":"../docs/wiki/art/game/abilities/paige/3-captivating-read.png","ability:paige:rallyingcharge":"../docs/wiki/art/game/abilities/paige/4-rallying-charge.png","ability:paradox:pulsegrenade":"../docs/wiki/art/game/abilities/paradox/1-pulse-grenade.png","ability:paradox:timewall":"../docs/wiki/art/game/abilities/paradox/2-time-wall.png","ability:paradox:kineticcarbine":"../docs/wiki/art/game/abilities/paradox/3-kinetic-carbine.png","ability:paradox:paradoxicalswap":"../docs/wiki/art/game/abilities/paradox/4-paradoxical-swap.png","ability:pocket:barrage":"../docs/wiki/art/game/abilities/pocket/1-barrage.png","ability:pocket:flyingcloak":"../docs/wiki/art/game/abilities/pocket/2-flying-cloak.png","ability:pocket:enchanterssatchel":"../docs/wiki/art/game/abilities/pocket/3-enchanter-s-satchel.png","ability:pocket:affliction":"../docs/wiki/art/game/abilities/pocket/4-affliction.png","ability:ratking:scrapgrenade":"../docs/wiki/art/game/abilities/rat-king/1-scrap-grenade.png","ability:ratking:ratswarm":"../docs/wiki/art/game/abilities/rat-king/2-rat-swarm.png","ability:ratking:royalpestments":"../docs/wiki/art/game/abilities/rat-king/3-royal-pestments.png","ability:ratking:ruleratannia":"../docs/wiki/art/game/abilities/rat-king/4-rule-ratannia.png","ability:rem:pillowtoss":"../docs/wiki/art/game/abilities/rem/1-pillow-toss.png","ability:rem:tagalong":"../docs/wiki/art/game/abilities/rem/2-tag-along.png","ability:rem:lilhelpers":"../docs/wiki/art/game/abilities/rem/3-lil-helpers.png","ability:rem:naptime":"../docs/wiki/art/game/abilities/rem/4-naptime.png","ability:seven:lightningball":"../docs/wiki/art/game/abilities/seven/1-lightning-ball.png","ability:seven:staticcharge":"../docs/wiki/art/game/abilities/seven/2-static-charge.png","ability:seven:powersurge":"../docs/wiki/art/game/abilities/seven/3-power-surge.png","ability:seven:stormcloud":"../docs/wiki/art/game/abilities/seven/4-storm-cloud.png","ability:shiv:serratedknives":"../docs/wiki/art/game/abilities/shiv/1-serrated-knives.png","ability:shiv:sliceanddice":"../docs/wiki/art/game/abilities/shiv/2-slice-and-dice.png","ability:shiv:bloodletting":"../docs/wiki/art/game/abilities/shiv/3-bloodletting.png","ability:shiv:killingblow":"../docs/wiki/art/game/abilities/shiv/4-killing-blow.png","ability:silver:slamfire":"../docs/wiki/art/game/abilities/silver/1-slam-fire.png","ability:silver:bootkick":"../docs/wiki/art/game/abilities/silver/2-boot-kick.png","ability:silver:entanglingbola":"../docs/wiki/art/game/abilities/silver/3-entangling-bola.png","ability:silver:lycancurse":"../docs/wiki/art/game/abilities/silver/4-lycan-curse.png","ability:sinclair:vexingbolt":"../docs/wiki/art/game/abilities/sinclair/1-vexing-bolt.png","ability:sinclair:spectralassistant":"../docs/wiki/art/game/abilities/sinclair/2-spectral-assistant.png","ability:sinclair:rabbithex":"../docs/wiki/art/game/abilities/sinclair/3-rabbit-hex.png","ability:sinclair:audienceparticipation":"../docs/wiki/art/game/abilities/sinclair/4-audience-participation.png","ability:solomon:setupbishop":"../docs/wiki/art/game/abilities/solomon/1-setup-bishop.png","ability:solomon:kingsideknight":"../docs/wiki/art/game/abilities/solomon/2-kingside-knight.png","ability:solomon:rookbattery":"../docs/wiki/art/game/abilities/solomon/3-rook-battery.png","ability:solomon:developqueen":"../docs/wiki/art/game/abilities/solomon/4-develop-queen.png","ability:thedoorman:callbell":"../docs/wiki/art/game/abilities/the-doorman/1-call-bell.png","ability:thedoorman:doorway":"../docs/wiki/art/game/abilities/the-doorman/2-doorway.png","ability:thedoorman:luggagecart":"../docs/wiki/art/game/abilities/the-doorman/3-luggage-cart.png","ability:thedoorman:hotelguest":"../docs/wiki/art/game/abilities/the-doorman/4-hotel-guest.png","ability:venator:consecratinggrenade":"../docs/wiki/art/game/abilities/venator/1-consecrating-grenade.png","ability:venator:gutshot":"../docs/wiki/art/game/abilities/venator/2-gutshot.png","ability:venator:hexlinedsnaptrap":"../docs/wiki/art/game/abilities/venator/3-hex-lined-snap-trap.png","ability:venator:iradomini":"../docs/wiki/art/game/abilities/venator/4-ira-domini.png","ability:victor:painbattery":"../docs/wiki/art/game/abilities/victor/1-pain-battery.png","ability:victor:jumpstart":"../docs/wiki/art/game/abilities/victor/2-jumpstart.png","ability:victor:auraofsuffering":"../docs/wiki/art/game/abilities/victor/3-aura-of-suffering.png","ability:victor:shockingreanimation":"../docs/wiki/art/game/abilities/victor/4-shocking-reanimation.png","ability:vindicta:stake":"../docs/wiki/art/game/abilities/vindicta/1-stake.png","ability:vindicta:flight":"../docs/wiki/art/game/abilities/vindicta/2-flight.png","ability:vindicta:crowfamiliar":"../docs/wiki/art/game/abilities/vindicta/3-crow-familiar.png","ability:vindicta:assassinate":"../docs/wiki/art/game/abilities/vindicta/4-assassinate.png","ability:violet:livingink":"../docs/wiki/art/game/abilities/violet/1-living-ink.png","ability:violet:flowstate":"../docs/wiki/art/game/abilities/violet/2-flow-state.png","ability:violet:stilllife":"../docs/wiki/art/game/abilities/violet/3-still-life.png","ability:violet:abstractlandscape":"../docs/wiki/art/game/abilities/violet/4-abstract-landscape.png","ability:viscous:splatter":"../docs/wiki/art/game/abilities/viscous/1-splatter.png","ability:viscous:thecube":"../docs/wiki/art/game/abilities/viscous/2-the-cube.png","ability:viscous:puddlepunch":"../docs/wiki/art/game/abilities/viscous/3-puddle-punch.png","ability:viscous:gooball":"../docs/wiki/art/game/abilities/viscous/4-goo-ball.png","ability:vyper:screwjabdagger":"../docs/wiki/art/game/abilities/vyper/1-screwjab-dagger.png","ability:vyper:lethalvenom":"../docs/wiki/art/game/abilities/vyper/2-lethal-venom.png","ability:vyper:slither":"../docs/wiki/art/game/abilities/vyper/3-slither.png","ability:vyper:petrifyingbola":"../docs/wiki/art/game/abilities/vyper/4-petrifying-bola.png","ability:warden:alchemicalflask":"../docs/wiki/art/game/abilities/warden/1-alchemical-flask.png","ability:warden:willpower":"../docs/wiki/art/game/abilities/warden/2-willpower.png","ability:warden:bindingword":"../docs/wiki/art/game/abilities/warden/3-binding-word.png","ability:warden:laststand":"../docs/wiki/art/game/abilities/warden/4-last-stand.png","ability:wraith:cardtrick":"../docs/wiki/art/game/abilities/wraith/1-card-trick.png","ability:wraith:projectmind":"../docs/wiki/art/game/abilities/wraith/2-project-mind.png","ability:wraith:fullauto":"../docs/wiki/art/game/abilities/wraith/3-full-auto.png","ability:wraith:telekinesis":"../docs/wiki/art/game/abilities/wraith/4-telekinesis.png","ability:yamato:powerslash":"../docs/wiki/art/game/abilities/yamato/1-power-slash.png","ability:yamato:flyingslash":"../docs/wiki/art/game/abilities/yamato/2-flying-slash.png","ability:yamato:crimsonslash":"../docs/wiki/art/game/abilities/yamato/3-crimson-slash.png","ability:yamato:shadowtransformation":"../docs/wiki/art/game/abilities/yamato/4-shadow-transformation.png","hero:abrams":"../docs/wiki/art/game/heroes/abrams/card.png","hero:apollo":"../docs/wiki/art/game/heroes/apollo/card.png","hero:baba":"../docs/wiki/art/game/heroes/baba/card.png","hero:bebop":"../docs/wiki/art/game/heroes/bebop/card.png","hero:billy":"../docs/wiki/art/game/heroes/billy/card.png","hero:calico":"../docs/wiki/art/game/heroes/calico/card.png","hero:celeste":"../docs/wiki/art/game/heroes/celeste/card.png","hero:deadmandanny":"../docs/wiki/art/game/heroes/deadman-danny/card.png","hero:drifter":"../docs/wiki/art/game/heroes/drifter/card.png","hero:dynamo":"../docs/wiki/art/game/heroes/dynamo/card.png","hero:graves":"../docs/wiki/art/game/heroes/graves/card.png","hero:greytalon":"../docs/wiki/art/game/heroes/grey-talon/card.png","hero:haze":"../docs/wiki/art/game/heroes/haze/card.png","hero:holliday":"../docs/wiki/art/game/heroes/holliday/card.png","hero:infernus":"../docs/wiki/art/game/heroes/infernus/card.png","hero:ivy":"../docs/wiki/art/game/heroes/ivy/card.png","hero:kelvin":"../docs/wiki/art/game/heroes/kelvin/card.png","hero:ladygeist":"../docs/wiki/art/game/heroes/lady-geist/card.png","hero:lash":"../docs/wiki/art/game/heroes/lash/card.png","hero:mcginnis":"../docs/wiki/art/game/heroes/mcginnis/card.png","hero:mina":"../docs/wiki/art/game/heroes/mina/card.png","hero:mirage":"../docs/wiki/art/game/heroes/mirage/card.png","hero:mokrill":"../docs/wiki/art/game/heroes/mo-krill/card.png","hero:nurseharrow":"../docs/wiki/art/game/heroes/nurse-harrow/card.png","hero:paige":"../docs/wiki/art/game/heroes/paige/card.png","hero:paradox":"../docs/wiki/art/game/heroes/paradox/card.png","hero:pocket":"../docs/wiki/art/game/heroes/pocket/card.png","hero:ratking":"../docs/wiki/art/game/heroes/rat-king/card.png","hero:rem":"../docs/wiki/art/game/heroes/rem/card.png","hero:seven":"../docs/wiki/art/game/heroes/seven/card.png","hero:shiv":"../docs/wiki/art/game/heroes/shiv/card.png","hero:silver":"../docs/wiki/art/game/heroes/silver/card.png","hero:sinclair":"../docs/wiki/art/game/heroes/sinclair/card.png","hero:solomon":"../docs/wiki/art/game/heroes/solomon/card.png","hero:thedoorman":"../docs/wiki/art/game/heroes/the-doorman/card.png","hero:venator":"../docs/wiki/art/game/heroes/venator/card.png","hero:victor":"../docs/wiki/art/game/heroes/victor/card.png","hero:vindicta":"../docs/wiki/art/game/heroes/vindicta/card.png","hero:violet":"../docs/wiki/art/game/heroes/violet/card.png","hero:viscous":"../docs/wiki/art/game/heroes/viscous/card.png","hero:vyper":"../docs/wiki/art/game/heroes/vyper/card.png","hero:warden":"../docs/wiki/art/game/heroes/warden/card.png","hero:wraith":"../docs/wiki/art/game/heroes/wraith/card.png","hero:yamato":"../docs/wiki/art/game/heroes/yamato/card.png","item:activereload":"../docs/wiki/art/game/items/active-reload.png","item:alchemicalfire":"../docs/wiki/art/game/items/alchemical-fire.png","item:arcanesurge":"../docs/wiki/art/game/items/arcane-surge.png","item:arcticblast":"../docs/wiki/art/game/items/arctic-blast.png","item:armorpiercer":"../docs/wiki/art/game/items/armor-piercer.png","item:ballisticenchantment":"../docs/wiki/art/game/items/ballistic-enchantment.png","item:battlevest":"../docs/wiki/art/game/items/battle-vest.png","item:berserker":"../docs/wiki/art/game/items/berserker.png","item:bloodtribute":"../docs/wiki/art/game/items/blood-tribute.png","item:boundlessspirit":"../docs/wiki/art/game/items/boundless-spirit.png","item:bulletlifesteal":"../docs/wiki/art/game/items/bullet-lifesteal.png","item:bulletresilience":"../docs/wiki/art/game/items/bullet-resilience.png","item:bulletresistshredder":"../docs/wiki/art/game/items/bullet-resist-shredder.png","item:burstfire":"../docs/wiki/art/game/items/burst-fire.png","item:capacitor":"../docs/wiki/art/game/items/capacitor.png","item:celestialblessing":"../docs/wiki/art/game/items/celestial-blessing.png","item:cheatdeath":"../docs/wiki/art/game/items/cheat-death.png","item:cloakofopportunity":"../docs/wiki/art/game/items/cloak-of-opportunity.png","item:closequarters":"../docs/wiki/art/game/items/close-quarters.png","item:coldfront":"../docs/wiki/art/game/items/cold-front.png","item:colossus":"../docs/wiki/art/game/items/colossus.png","item:compresscooldown":"../docs/wiki/art/game/items/compress-cooldown.png","item:counterspell":"../docs/wiki/art/game/items/counterspell.png","item:cripplingheadshot":"../docs/wiki/art/game/items/crippling-headshot.png","item:crushingfists":"../docs/wiki/art/game/items/crushing-fists.png","item:cultistsacrifice":"../docs/wiki/art/game/items/cultist-sacrifice.png","item:cursedrelic":"../docs/wiki/art/game/items/cursed-relic.png","item:debuffreducer":"../docs/wiki/art/game/items/debuff-reducer.png","item:decay":"../docs/wiki/art/game/items/decay.png","item:disarminghex":"../docs/wiki/art/game/items/disarming-hex.png","item:dispelmagic":"../docs/wiki/art/game/items/dispel-magic.png","item:divinebarrier":"../docs/wiki/art/game/items/divine-barrier.png","item:divinerskevlar":"../docs/wiki/art/game/items/diviner-s-kevlar.png","item:durationextender":"../docs/wiki/art/game/items/duration-extender.png","item:echoshard":"../docs/wiki/art/game/items/echo-shard.png","item:electricslippers":"../docs/wiki/art/game/items/electric-slippers.png","item:enchantersemblem":"../docs/wiki/art/game/items/enchanter-s-emblem.png","item:enduringspeed":"../docs/wiki/art/game/items/enduring-speed.png","item:escalatingexposure":"../docs/wiki/art/game/items/escalating-exposure.png","item:escalatingresilience":"../docs/wiki/art/game/items/escalating-resilience.png","item:eternalgift":"../docs/wiki/art/game/items/eternal-gift.png","item:etherealshift":"../docs/wiki/art/game/items/ethereal-shift.png","item:expressshot":"../docs/wiki/art/game/items/express-shot.png","item:extendedmagazine":"../docs/wiki/art/game/items/extended-magazine.png","item:extracharge":"../docs/wiki/art/game/items/extra-charge.png","item:extrahealth":"../docs/wiki/art/game/items/extra-health.png","item:extraregen":"../docs/wiki/art/game/items/extra-regen.png","item:extraspirit":"../docs/wiki/art/game/items/extra-spirit.png","item:extrastamina":"../docs/wiki/art/game/items/extra-stamina.png","item:fleetfoot":"../docs/wiki/art/game/items/fleetfoot.png","item:focuslens":"../docs/wiki/art/game/items/focus-lens.png","item:fortitude":"../docs/wiki/art/game/items/fortitude.png","item:frenzy":"../docs/wiki/art/game/items/frenzy.png","item:furytrance":"../docs/wiki/art/game/items/fury-trance.png","item:glasscannon":"../docs/wiki/art/game/items/glass-cannon.png","item:goldengooseegg":"../docs/wiki/art/game/items/golden-goose-egg.png","item:greaterexpansion":"../docs/wiki/art/game/items/greater-expansion.png","item:grit":"../docs/wiki/art/game/items/grit.png","item:guardianward":"../docs/wiki/art/game/items/guardian-ward.png","item:hauntingshot":"../docs/wiki/art/game/items/haunting-shot.png","item:headhunter":"../docs/wiki/art/game/items/headhunter.png","item:headshotbooster":"../docs/wiki/art/game/items/headshot-booster.png","item:healbane":"../docs/wiki/art/game/items/healbane.png","item:healingbooster":"../docs/wiki/art/game/items/healing-booster.png","item:healingnova":"../docs/wiki/art/game/items/healing-nova.png","item:healingrite":"../docs/wiki/art/game/items/healing-rite.png","item:healingtempo":"../docs/wiki/art/game/items/healing-tempo.png","item:heroicaura":"../docs/wiki/art/game/items/heroic-aura.png","item:highvelocityrounds":"../docs/wiki/art/game/items/high-velocity-rounds.png","item:hollowpoint":"../docs/wiki/art/game/items/hollow-point.png","item:huntersaura":"../docs/wiki/art/game/items/hunter-s-aura.png","item:improvedspirit":"../docs/wiki/art/game/items/improved-spirit.png","item:indomitable":"../docs/wiki/art/game/items/indomitable.png","item:infiniterounds":"../docs/wiki/art/game/items/infinite-rounds.png","item:infuser":"../docs/wiki/art/game/items/infuser.png","item:inhibitor":"../docs/wiki/art/game/items/inhibitor.png","item:intensifyingmagazine":"../docs/wiki/art/game/items/intensifying-magazine.png","item:juggernaut":"../docs/wiki/art/game/items/juggernaut.png","item:kineticdash":"../docs/wiki/art/game/items/kinetic-dash.png","item:knockdown":"../docs/wiki/art/game/items/knockdown.png","item:leech":"../docs/wiki/art/game/items/leech.png","item:lifestrike":"../docs/wiki/art/game/items/lifestrike.png","item:lightningscroll":"../docs/wiki/art/game/items/lightning-scroll.png","item:longrange":"../docs/wiki/art/game/items/long-range.png","item:luckyshot":"../docs/wiki/art/game/items/lucky-shot.png","item:magiccarpet":"../docs/wiki/art/game/items/magic-carpet.png","item:majesticleap":"../docs/wiki/art/game/items/majestic-leap.png","item:meleecharge":"../docs/wiki/art/game/items/melee-charge.png","item:meleelifesteal":"../docs/wiki/art/game/items/melee-lifesteal.png","item:mercurialmagnum":"../docs/wiki/art/game/items/mercurial-magnum.png","item:metalskin":"../docs/wiki/art/game/items/metal-skin.png","item:monsterrounds":"../docs/wiki/art/game/items/monster-rounds.png","item:mysticburst":"../docs/wiki/art/game/items/mystic-burst.png","item:mysticexpansion":"../docs/wiki/art/game/items/mystic-expansion.png","item:mysticregeneration":"../docs/wiki/art/game/items/mystic-regeneration.png","item:mysticreverb":"../docs/wiki/art/game/items/mystic-reverb.png","item:mysticshot":"../docs/wiki/art/game/items/mystic-shot.png","item:mysticslow":"../docs/wiki/art/game/items/mystic-slow.png","item:mysticvulnerability":"../docs/wiki/art/game/items/mystic-vulnerability.png","item:mysticalpiano":"../docs/wiki/art/game/items/mystical-piano.png","item:nullificationburst":"../docs/wiki/art/game/items/nullification-burst.png","item:omnichargesignet":"../docs/wiki/art/game/items/omnicharge-signet.png","item:openingrounds":"../docs/wiki/art/game/items/opening-rounds.png","item:phantomstrike":"../docs/wiki/art/game/items/phantom-strike.png","item:platedarmor":"../docs/wiki/art/game/items/plated-armor.png","item:pointblank":"../docs/wiki/art/game/items/point-blank.png","item:prismblast":"../docs/wiki/art/game/items/prism-blast.png","item:quicksilverreload":"../docs/wiki/art/game/items/quicksilver-reload.png","item:radiantregeneration":"../docs/wiki/art/game/items/radiant-regeneration.png","item:rapidrecharge":"../docs/wiki/art/game/items/rapid-recharge.png","item:rapidrounds":"../docs/wiki/art/game/items/rapid-rounds.png","item:reactivebarrier":"../docs/wiki/art/game/items/reactive-barrier.png","item:rebuttal":"../docs/wiki/art/game/items/rebuttal.png","item:rechargingrush":"../docs/wiki/art/game/items/recharging-rush.png","item:refresher":"../docs/wiki/art/game/items/refresher.png","item:rescuebeam":"../docs/wiki/art/game/items/rescue-beam.png","item:restorativelocket":"../docs/wiki/art/game/items/restorative-locket.png","item:restorativeshot":"../docs/wiki/art/game/items/restorative-shot.png","item:returnfire":"../docs/wiki/art/game/items/return-fire.png","item:ricochet":"../docs/wiki/art/game/items/ricochet.png","item:runedgauntlets":"../docs/wiki/art/game/items/runed-gauntlets.png","item:rustedbarrel":"../docs/wiki/art/game/items/rusted-barrel.png","item:scourge":"../docs/wiki/art/game/items/scourge.png","item:seraphimwings":"../docs/wiki/art/game/items/seraphim-wings.png","item:shadowstrike":"../docs/wiki/art/game/items/shadow-strike.png","item:shadowweave":"../docs/wiki/art/game/items/shadow-weave.png","item:sharpshooter":"../docs/wiki/art/game/items/sharpshooter.png","item:shrinkray":"../docs/wiki/art/game/items/shrink-ray.png","item:silencewave":"../docs/wiki/art/game/items/silence-wave.png","item:silencer":"../docs/wiki/art/game/items/silencer.png","item:siphonbullets":"../docs/wiki/art/game/items/siphon-bullets.png","item:slowingbullets":"../docs/wiki/art/game/items/slowing-bullets.png","item:slowinghex":"../docs/wiki/art/game/items/slowing-hex.png","item:spellbreaker":"../docs/wiki/art/game/items/spellbreaker.png","item:spellslinger":"../docs/wiki/art/game/items/spellslinger.png","item:spiritburn":"../docs/wiki/art/game/items/spirit-burn.png","item:spiritlifesteal":"../docs/wiki/art/game/items/spirit-lifesteal.png","item:spiritrend":"../docs/wiki/art/game/items/spirit-rend.png","item:spiritresilience":"../docs/wiki/art/game/items/spirit-resilience.png","item:spiritsap":"../docs/wiki/art/game/items/spirit-sap.png","item:spiritshielding":"../docs/wiki/art/game/items/spirit-shielding.png","item:spiritshredder":"../docs/wiki/art/game/items/spirit-shredder.png","item:spiritsnatch":"../docs/wiki/art/game/items/spirit-snatch.png","item:spiritstrike":"../docs/wiki/art/game/items/spirit-strike.png","item:spiritualoverflow":"../docs/wiki/art/game/items/spiritual-overflow.png","item:splitshot":"../docs/wiki/art/game/items/split-shot.png","item:sprintboots":"../docs/wiki/art/game/items/sprint-boots.png","item:staminamastery":"../docs/wiki/art/game/items/stamina-mastery.png","item:superiorcooldown":"../docs/wiki/art/game/items/superior-cooldown.png","item:superiorduration":"../docs/wiki/art/game/items/superior-duration.png","item:suppressor":"../docs/wiki/art/game/items/suppressor.png","item:surgeofpower":"../docs/wiki/art/game/items/surge-of-power.png","item:swiftstriker":"../docs/wiki/art/game/items/swift-striker.png","item:tankbuster":"../docs/wiki/art/game/items/tankbuster.png","item:teslabullets":"../docs/wiki/art/game/items/tesla-bullets.png","item:titanicmagazine":"../docs/wiki/art/game/items/titanic-magazine.png","item:tormentpulse":"../docs/wiki/art/game/items/torment-pulse.png","item:toxicbullets":"../docs/wiki/art/game/items/toxic-bullets.png","item:transcendentcooldown":"../docs/wiki/art/game/items/transcendent-cooldown.png","item:trophycollector":"../docs/wiki/art/game/items/trophy-collector.png","item:unstableconcoction":"../docs/wiki/art/game/items/unstable-concoction.png","item:unstoppable":"../docs/wiki/art/game/items/unstoppable.png","item:vampiricburst":"../docs/wiki/art/game/items/vampiric-burst.png","item:veilwalker":"../docs/wiki/art/game/items/veil-walker.png","item:vortexweb":"../docs/wiki/art/game/items/vortex-web.png","item:warpstone":"../docs/wiki/art/game/items/warp-stone.png","item:weakeningheadshot":"../docs/wiki/art/game/items/weakening-headshot.png","item:weaponshielding":"../docs/wiki/art/game/items/weapon-shielding.png","item:weightedshots":"../docs/wiki/art/game/items/weighted-shots.png","item:witchmail":"../docs/wiki/art/game/items/witchmail.png"};
  const previousArt=artCandidates;
  artCandidates=function(key){
    const fallback=previousArt(key);
    const path=local[key];
    return [...new Set([...fallback.filter(v=>v.startsWith('data:')),...(artOn&&path?[path]:[]),...fallback])];
  };
  const css=make('style');
  css.textContent=`
    :root{--zip-brass:#bca477;--zip-brass-lo:#7e6b47}
    .companion-reduce-motion *, .companion-reduce-motion *::before,.companion-reduce-motion *::after{animation-duration:.001ms!important;animation-iteration-count:1!important;transition-duration:.001ms!important;scroll-behavior:auto!important}
    .companion-reduce-motion .fx-tilt{transform:none!important}
    .page:not(#home):not(#profile)>.section-art{display:none!important}
    .page:not(#home):not(#profile)>h1,.page:not(#home):not(#profile)>.page-title h1{font-family:var(--game-head)!important;text-transform:uppercase;font-weight:750;letter-spacing:.03em;color:var(--game-title)}
    #nav a svg,.ux-mobile-nav svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round;flex:none}
    .top .wordmark{flex:1}.top-controls{min-width:0}.top-controls #globalButton{font-size:0;min-width:44px;width:44px}.top-controls #globalButton::after{content:"⌕";font:700 24px/1 system-ui}
    #home .hero-banner h1{font-family:Georgia,serif!important;font-weight:700;text-transform:none;letter-spacing:-.035em}
    #home .hero-banner{min-height:340px}#home .hero-banner .actions{flex-wrap:wrap}
    #home .zip-search-hint{font-size:.8rem;color:#e4d9c2;align-self:center}
    #homeHeroes .tile.ux-hero{padding:8px!important;border:1px solid var(--line)!important;border-radius:12px;background:var(--surface)!important}
    #homeHeroes .ux-card-stage{height:auto;aspect-ratio:280/330;background:radial-gradient(ellipse at 50% 20%,color-mix(in srgb,var(--card-ink) 38%,#1b2029),#141820 75%);border-radius:8px;overflow:hidden}
    #homeHeroes .ux-card-stage::before{display:none}#homeHeroes .ux-card-stage::after{inset:auto 0 0;height:40%;border:0;background:linear-gradient(transparent,#0b0d11e6)}
    #homeHeroes .ux-card-stage .hero-art.ux-card-portrait{inset:0;z-index:-1}#homeHeroes .ux-card-portrait img{object-position:center top;mask-image:none}
    #homeHeroes .ux-card-name{inset:auto 0 0;text-align:left;background:none;font:750 1.1rem/1.1 var(--game-head);text-transform:uppercase}
    #heroGrid .ux-card-portrait img{object-position:center top;transform:translateY(-2%) scale(1.04)}
    #homeHeroes .ux-stamps{display:flex;justify-content:center;gap:6px;flex-wrap:wrap;margin-top:10px}
    #homeHeroes .ux-stamp,.zip-compare-stamp,.zip-mark{--ink:#e4d9c3;display:inline-block;padding:5px 7px 4px;border:2px solid var(--ink);border-radius:3px;color:var(--ink);font:600 .78rem/1 Impact,Haettenschweiler,"Arial Narrow",sans-serif;letter-spacing:.04em;text-transform:uppercase;box-shadow:inset 0 0 0 1px var(--surface),inset 0 0 0 2px var(--ink);transform:rotate(-2.5deg)}
    :is(#homeHeroes .ux-stamp,.zip-compare-stamp).range{transform:rotate(1.8deg)}
    :is(#homeHeroes .ux-stamp,.zip-compare-stamp).single{--ink:#91a9cb}:is(#homeHeroes .ux-stamp,.zip-compare-stamp).burst{--ink:#b6a1cc}:is(#homeHeroes .ux-stamp,.zip-compare-stamp).auto{--ink:#c77f71}:is(#homeHeroes .ux-stamp,.zip-compare-stamp).spread{--ink:#c9a16e}:is(#homeHeroes .ux-stamp,.zip-compare-stamp).beam{--ink:#86b5a4}:is(#homeHeroes .ux-stamp,.zip-compare-stamp).splash{--ink:#c28ea8}
    body.light :is(#homeHeroes .ux-stamp,.zip-compare-stamp,.zip-mark){--ink:#67502c}
    #homeHeroes .ux-decoline{display:flex;align-items:center;justify-content:center;gap:5px;color:var(--zip-brass);font:700 .8rem/1.2 var(--game-head);text-transform:uppercase;flex-wrap:wrap;margin:12px 0 4px}
    #homeHeroes .ux-decoline::before,#homeHeroes .ux-decoline::after,.zip-deco::before,.zip-deco::after{content:"";height:3px;border-top:1px solid var(--zip-brass-lo);border-bottom:1px solid var(--zip-brass-lo);flex:1;min-width:6px}
    #homeHeroes .ux-decoline i{font-style:normal;font-size:9px}
    #homeHeroes .ux-mix{height:6px}
    .ux-weapon-panel{background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:10px 14px;margin:8px 0 16px}
    .ux-weapon-panel .ux-filter-block{display:flex;align-items:baseline;gap:10px;margin:8px 0}.ux-weapon-panel .ux-filter-block h3{min-width:80px;font:700 .72rem/1.2 var(--game-head);text-transform:uppercase;letter-spacing:.08em}
    .ux-weapon-panel .ux-chip-row{flex:1}.ux-weapon-panel .ux-chip-row button{font:600 .8rem/1 system-ui;text-transform:none;letter-spacing:0}
    #draft .panel,#compare .panel,#tracker .panel,#items .ux-shop-col{border-radius:5px}
    #draft label,#compare label{font:700 .85rem/1.3 var(--game-head);text-transform:uppercase;letter-spacing:.07em;color:var(--game-title)}
    #draft .formgrid{grid-template-columns:repeat(2,minmax(0,1fr));align-items:start;gap:14px}#draft .formgrid>label:has(#draftNeed){grid-column:1/-1}
    #draftHeroArt{display:none!important}#draft .ux-selection{min-height:68px}
    #draft #draftHero+.ux-selection,#compare .ux-selection{min-height:100px;gap:12px;background:var(--surface2)}
    #draft #draftHero+.ux-selection .hero-art,#compare .ux-selection .hero-art{height:78px;width:66px}
    #draft #draftRound+.ux-segments button{min-width:44px;aspect-ratio:1}#draft #draftRound+.ux-segments button[aria-pressed=true],#draft #draftNeed+.ux-segments button[aria-pressed=true]{transform:rotate(-2deg);box-shadow:0 3px 7px #0005}
    #draft #offers{grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
    #draft #offers>label{border:1px dashed var(--line);border-radius:4px;padding:10px;min-width:0}
    #draft #offers .ux-selection{display:flex;flex-direction:column;justify-content:center;text-align:center;min-height:104px;margin-top:8px}
    #draft #offers .ux-selection .item-art{width:52px;height:52px}
    #draft #offers .offer-preview .item-art{display:none}#draft #offers .offer-preview{font:400 .75rem/1.3 system-ui;text-transform:none;letter-spacing:0}
    #draft .rank.best{border:2px solid var(--game-active);background:var(--surface2)}
    #draft .rank h3{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
    #draft .rank .zip-score{font:750 1.45rem/1 var(--game-head);margin-left:auto;color:var(--fg)}
    #draft .rank .zip-score small{display:block;font:700 .62rem/1.2 var(--game-head);color:var(--muted);text-transform:uppercase}
    .zip-item-picker{grid-template-columns:repeat(auto-fill,minmax(min(100%,92px),1fr));margin-top:10px}
    .zip-item-picker .ux-pick{flex-direction:column;justify-content:start;min-height:108px;text-align:center;font-size:.77rem}
    .zip-item-picker .ux-pick .item-art{width:46px;height:46px}
    .zip-item-picker .ux-pick small{font-size:.65rem}
    .ux-shop-items{grid-template-columns:repeat(3,minmax(0,1fr))}
    .ux-shop-tile{border-color:color-mix(in srgb,var(--ux-color) 42%,var(--line));background:color-mix(in srgb,var(--ux-color) 10%,var(--surface));min-height:91px}
    .ux-shop-tile .item-art{width:42px;height:42px}
    #compare .ux-compare-table td{vertical-align:middle}#compare .ux-compare-table .hero-art.large{height:clamp(92px,16vw,170px);width:100%;max-width:190px;margin:auto}
    #compare .ux-compare-table h3{color:var(--fg);font:700 1.1rem/1.2 var(--game-head);text-transform:uppercase;text-align:center}
    #compare .ux-compare-table th{font:700 .85rem/1.3 var(--game-head);text-transform:uppercase;color:var(--game-title)}
    #compare .ux-compare-table td .ability .avatar{border-radius:50%;width:40px;height:40px}
    #compare .zip-versus{align-self:center;text-align:center;color:var(--zip-brass);font:700 1.2rem/1 Georgia}
    #compare .formgrid{grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);align-items:center}
    .zip-deco{display:flex;gap:8px;align-items:center;color:var(--zip-brass)!important;font:700 .9rem/1.2 var(--game-head)!important;letter-spacing:.09em;text-transform:uppercase}
    .zip-rank-list{display:grid;gap:10px;margin:14px 0}
    .zip-trial{display:grid;grid-template-columns:30px 62px minmax(100px,1fr) minmax(120px,1.5fr) 64px;gap:12px;align-items:center;border:1px solid var(--line);padding:10px;border-radius:5px;background:var(--surface)}
    .zip-trial:first-child{border-color:var(--game-active)}
    .zip-trial>.hero-art{width:62px;height:76px}
    .zip-trial h3{font:750 1.2rem/1.1 var(--game-head);text-transform:uppercase;margin:0}
    .zip-trial .zip-rating{font:750 1.65rem/1 var(--game-head);color:var(--fg);text-align:right}
    .zip-trial .zip-rating small{display:block;font:600 .65rem/1.1 var(--game-head);color:var(--muted);text-transform:uppercase}
    .zip-trial-bars{display:grid;grid-template-columns:1fr 1fr;gap:4px 9px}
    .zip-trial-bars span{font-size:.7rem;color:var(--muted)}
    .zip-trial-bars progress{display:block;width:100%;height:7px;accent-color:var(--accent)}
    #learn .zip-learn-shell{display:grid;grid-template-columns:minmax(180px,245px) minmax(0,1fr);gap:20px;align-items:start}
    #learn .zip-toc{display:grid;gap:5px;min-width:0}
    #learn .zip-toc button{display:grid;grid-template-columns:25px minmax(0,1fr) 18px;gap:6px;align-items:center;text-align:left;min-height:44px;font-size:.8rem;padding:8px}
     #learn .zip-toc button[hidden]{display:none!important}
    #learn .zip-toc button[aria-current=page]{background:var(--game-active);color:var(--game-active-text);transform:rotate(-1deg)}
    #learn .zip-toc .zip-deco{margin:12px 0 3px}
    #learn .zip-reader{min-width:0}
    #learn .zip-reader .chapter{padding:clamp(12px,2.5vw,24px);border-radius:5px}
    #learn .zip-reader .chapter summary{font:700 clamp(1.4rem,3.1vw,2.5rem)/1.15 Georgia,serif;display:block;color:var(--fg);pointer-events:none;list-style:none}
    #learn .zip-reader .chapter summary::-webkit-details-marker{display:none}
    #learn .zip-reader .chapter summary .chapter-num,#learn .zip-reader .chapter summary .chapter-thumb{display:none}
    #learn .zip-reader .chapter[hidden]{display:none!important}
    #learn .zip-reader .chapter-body{padding:8px 0 0}
    #learn .zip-reader .chapter-illustration{height:auto;min-height:0}
    #learn .zip-reader .chapter-art-cards{position:relative;display:flex;flex-wrap:wrap;gap:8px;justify-content:start}
    #learn .zip-reader .chapter-illustration>.section-scene{display:none}
    #learn .zip-reader .chapter-art-card{min-width:60px;max-width:90px;height:auto;min-height:50px}
    #learn .zip-reader .chapter-art-card img{height:55px;object-fit:contain}
    #learn .zip-chapter-nav{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-top:16px}
    #learn .zip-progress{font:700 .85rem/1 var(--game-head);text-transform:uppercase;color:var(--game-title)}
    #learn #openChapters,#learn #closeChapters{display:none!important}
    #profile .proto-overview{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
    #profile .proto-overview> *{grid-column:1/-1}
    #profile .proto-overview .zip-gun,#profile .proto-overview .zip-build{grid-column:auto;min-width:0;padding:14px;border:1px solid var(--line);border-radius:4px;background:var(--surface2)}
    #profile .zip-build .bar-label{display:none}
    #profile .zip-build .zip-numbers{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;text-align:center;margin:12px 0}
    #profile .zip-build .zip-numbers strong{display:block;font:750 2rem/1 var(--game-head)}
    #profile .mb-item.is-owned .mb-check{border:2px solid currentColor;padding:4px;border-radius:2px;font:700 .65rem/1 var(--game-head);transform:rotate(-4deg)}
    #profile .mb-item.is-owned .mb-check::after{content:" OWNED"}
    #profile .proto-counter-panel h3{color:var(--game-title);border-bottom:1px solid var(--line);padding-bottom:6px}
    @media(max-width:700px){
      #home .hero-banner{min-height:270px}
      #draft .formgrid{grid-template-columns:1fr}
      #draft #offers{grid-template-columns:repeat(3,minmax(0,1fr));gap:5px}
      #draft #offers>label{padding:5px;font-size:.72rem}
      #draft #offers .ux-selection{padding:4px;min-height:85px;font-size:.72rem}
      #draft #offers .ux-selection .item-art{width:36px;height:36px}
      #draft #offers .offer-preview{display:none}
      #compare .formgrid{gap:5px}#compare .ux-selection{flex-direction:column;gap:4px;font-size:.75rem;padding:5px}
      #compare .ux-compare-table{font-size:.77rem}
      #compare .zip-compare-stamp{font-size:.65rem;white-space:normal;padding:4px}
      .zip-trial{grid-template-columns:22px 45px minmax(0,1fr) 55px;gap:7px}
      .zip-trial>.hero-art{width:45px;height:55px}
      .zip-trial-bars{grid-row:2;grid-column:2/-1}
      #learn .zip-learn-shell{grid-template-columns:minmax(0,1fr);gap:12px}
      #learn .zip-toc{max-height:240px;overflow:auto}
      #profile .proto-overview{grid-template-columns:1fr}
      .ux-weapon-panel .ux-filter-block{display:block}.ux-weapon-panel .ux-filter-block h3{margin-bottom:5px}
      .top-controls{gap:3px}.top-controls button{min-width:44px;padding:5px}
    }


    /* Faded print treatment: color grade imagery only, not page layout or readable text. */
    :is(.hero-art,.item-art,.ability-art,.proto-ability,.section-art,.chapter-art-card,.tool-image,.chapter-thumb) img[data-art],
    img:is(.banner-art,.brand-art,.section-scene)[data-art],
    img[data-fx="city-scene"]{
      filter:var(--art-grade,saturate(.74) sepia(.10));
    }
    :is([data-fx="scene-wallpaper"],[data-fx="scene-atmosphere"],[data-fx="scene-banner"]) {filter:saturate(.58) sepia(.12)}
    body.light .brand-art.ready{filter:var(--art-grade,saturate(.74) sepia(.10)) drop-shadow(0 0 2px #131313)}
    /* Match the sidebar's selected, slightly askew paper labels. Preserve functional controls. */
    :is(.actions,.proto-actions,.ux-hero-actions,.ux-dialog-footer,.ux-setting-actions,.zip-chapter-nav) > button:not(.primary,.star,.ux-switch,.ux-hero-open,.itembtn,.ux-pick,.ux-shop-tile,.ux-search-result,.mb-toggle,[data-learning-key],[aria-pressed]),button.primary:not(.ux-hero-open){
      border-radius:3px;
      font-family:var(--game-head);
      font-weight:750;
      letter-spacing:.04em;
      text-transform:uppercase;
      background-image:none;
      box-shadow:0 4px 9px #0004;
      transition:background-color 140ms ease,color 140ms ease,border-color 140ms ease,box-shadow 140ms ease;
    }
    :is(.actions,.proto-actions,.ux-hero-actions,.ux-dialog-footer,.ux-setting-actions,.zip-chapter-nav) > button:not(.primary,.star,.ux-switch,.ux-hero-open,.itembtn,.ux-pick,.ux-shop-tile,.ux-search-result,.mb-toggle,[data-learning-key],[aria-pressed]){
      background-color:var(--surface2);
      color:var(--fg);
      border-color:var(--game-frame);
    }
    button.primary:not(.ux-hero-open){
      background-color:var(--game-active);
      color:var(--game-active-text);
      border-color:var(--game-active);
      transform:rotate(-1.6deg);
      box-shadow:0 6px 14px #0006;
    }
    /* Both masthead actions are printed paper labels, like the sidebar. */
    #home .hero-banner .actions button.primary{
      background:var(--game-active);
      color:var(--game-active-text);
      border-color:var(--game-active);
    }
    #home .hero-banner .actions button:not(.primary){
      background:color-mix(in srgb,var(--game-active) 82%,var(--game-frame));
      color:var(--game-active-text);
      border-color:transparent;
      min-height:46px;
      padding:10px 18px;
      transform:rotate(1deg);
    }
    @media(hover:hover) and (pointer:fine){
      :is(.actions,.proto-actions,.ux-hero-actions,.ux-dialog-footer,.ux-setting-actions,.zip-chapter-nav) > button:not(.primary,.star,.ux-switch,.ux-hero-open,.itembtn,.ux-pick,.ux-shop-tile,.ux-search-result,.mb-toggle,[data-learning-key],[aria-pressed]):not(:disabled):hover{
        background-color:var(--game-active);
        color:var(--game-active-text);
        border-color:var(--game-active);
        box-shadow:0 6px 14px #0006;
      }
      button.primary:not(.ux-hero-open):not(:disabled):hover,#home .hero-banner .actions button:not(:disabled):hover{
        background-color:color-mix(in srgb,var(--game-active) 90%,var(--game-frame));
        color:var(--game-active-text);
        border-color:var(--game-active);
      }
    }
    :is(.actions,.proto-actions,.ux-hero-actions,.ux-dialog-footer,.ux-setting-actions,.zip-chapter-nav) > button:not(.primary,.star,.ux-switch,.ux-hero-open,.itembtn,.ux-pick,.ux-shop-tile,.ux-search-result,.mb-toggle,[data-learning-key],[aria-pressed]):not(:disabled):active,button.primary:not(.ux-hero-open):not(:disabled):active{
      box-shadow:0 1px 3px #0005;
      transform:none;
    }
    :is(.actions,.proto-actions,.ux-hero-actions,.ux-dialog-footer,.ux-setting-actions,.zip-chapter-nav) > button:not(.primary,.star,.ux-switch,.ux-hero-open,.itembtn,.ux-pick,.ux-shop-tile,.ux-search-result,.mb-toggle,[data-learning-key],[aria-pressed]):focus-visible,button.primary:not(.ux-hero-open):focus-visible{outline:2px solid var(--accent);outline-offset:3px}
    :is(.actions,.proto-actions,.ux-hero-actions,.ux-dialog-footer,.ux-setting-actions,.zip-chapter-nav) > button:not(.primary,.star,.ux-switch,.ux-hero-open,.itembtn,.ux-pick,.ux-shop-tile,.ux-search-result,.mb-toggle,[data-learning-key],[aria-pressed]):disabled,button.primary:not(.ux-hero-open):disabled{cursor:not-allowed;transform:none;box-shadow:none}
    @media(prefers-reduced-motion:reduce){
      :is(.actions,.proto-actions,.ux-hero-actions,.ux-dialog-footer,.ux-setting-actions,.zip-chapter-nav) > button:not(.primary,.star,.ux-switch,.ux-hero-open,.itembtn,.ux-pick,.ux-shop-tile,.ux-search-result,.mb-toggle,[data-learning-key],[aria-pressed]),button.primary:not(.ux-hero-open),#home .hero-banner .actions button:not(.primary){transition:none!important}
    }
    .companion-reduce-motion :is(:is(.actions,.proto-actions,.ux-hero-actions,.ux-dialog-footer,.ux-setting-actions,.zip-chapter-nav) > button:not(.primary,.star,.ux-switch,.ux-hero-open,.itembtn,.ux-pick,.ux-shop-tile,.ux-search-result,.mb-toggle,[data-learning-key],[aria-pressed]),button.primary:not(.ux-hero-open),#home .hero-banner .actions button:not(.primary)){transition:none!important}
  `;
  document.head.append(css);
  const icons={home:'<path d="M3 11.5 12 4l9 7.5M5.5 10v9.5h13V10M10 19.5v-5h4v5"/>',heroes:'<path d="M12 3c-3.6 0-6 2.6-6 6.2 0 2.4 1.1 4.3 2.6 5.4L9 21h6l.4-6.4c1.5-1.1 2.6-3 2.6-5.4C18 5.6 15.6 3 12 3zM9.2 10.2h1.6M13.2 10.2h1.6"/>',items:'<rect x="4" y="4" width="7" height="7" rx="1"/><rect x="13" y="4" width="7" height="7" rx="1"/><rect x="4" y="13" width="7" height="7" rx="1"/><rect x="13" y="13" width="7" height="7" rx="1"/>',draft:'<rect x="3" y="7" width="7" height="12" rx="1" transform="rotate(-8 6.5 13)"/><rect x="8.5" y="5" width="7" height="12" rx="1"/><rect x="14" y="7" width="7" height="12" rx="1" transform="rotate(8 17.5 13)"/>',compare:'<path d="M4 8h14M14 4l4 4-4 4M20 16H6M10 12l-4 4 4 4"/>',tracker:'<rect x="5" y="4" width="14" height="17" rx="1.5"/><path d="M9 4V3h6v1M8.5 12.5l2.3 2.3 4.7-4.8"/>',learn:'<path d="M4 5.5C6.5 4.5 9.5 4.5 12 6c2.5-1.5 5.5-1.5 8-.5V19c-2.5-1-5.5-1-8 .5-2.5-1.5-5.5-1.5-8-.5zM12 6v13.5"/>',more:'<path d="M4 7h16M4 12h16M4 17h16"/>'};
  for(const a of document.querySelectorAll('#nav a,.ux-mobile-nav a,.ux-mobile-nav button')){
    const key=a.dataset.nav||'more',label=key==='draft'?'Draft':a.textContent.replace(a.querySelector('span')?.textContent||'','').trim();
    if(icons[key])a.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+icons[key]+'</svg>'+esc(label||'More');
  }
  const banner=$id('home').querySelector('.hero-banner'),hint=make('span','zip-search-hint','CTRL K · Search');banner.querySelector('.actions').append(hint);
  $id('rankDraft').textContent='Compare offers';
  const vs=make('span','zip-versus','vs');$id('compareA').closest('label').after(vs);
  const compare=$id('compareResult');
  const historyRoot=$id('history'),ranks=make('div','zip-rank-list');historyRoot.before(ranks);
  function rankTrials(){
    const groups=heroes.map(h=>{const trials=state.trials.filter(t=>t.hero===h.id);return {h,trials,scores:dimensions.map((_,i)=>trials.length?trials.reduce((sum,t)=>sum+t.ratings[i],0)/trials.length:0)}}).filter(g=>g.trials.length).sort((a,b)=>b.scores[4]-a.scores[4]);
    ranks.replaceChildren();
    if(!groups.length)return;
    ranks.append(make('h3','zip-deco','Your favorites so far'));
    groups.forEach((g,i)=>{
      const row=make('article','zip-trial'),rank=make('strong','',String(i+1)),portrait=make('div');portrait.innerHTML=heroArt(g.h);const art=portrait.firstElementChild;
      const name=make('div');name.append(make('h3','',g.h.name),make('p','muted small',g.trials.length+' playtest'+(g.trials.length===1?'':'s')+' · last: '+g.trials.at(-1).date));
      const bars=make('div','zip-trial-bars');['Gun','Abilities','Freedom','Ease'].forEach((label,j)=>{const cell=make('span','',label+' '+g.scores[j].toFixed(1));const p=make('progress');p.max=10;p.value=g.scores[j];p.setAttribute('aria-label',label+' rating');cell.append(p);bars.append(cell)});
      const score=make('div','zip-rating',g.scores[4].toFixed(1));score.append(make('small','','Play again / 10'));row.append(rank,art,name,bars,score);ranks.append(row)
    });
    artRefresh()
  }
  new MutationObserver(rankTrials).observe(historyRoot,{childList:true});rankTrials();
  const results=$id('draftResults');
  function draftMarks(){
    for(const card of results.querySelectorAll('.rank')){
      if(card.querySelector('.zip-score'))continue;
      const pick=card.querySelector('[data-pick]');if(!pick)continue;
      const item=I.get(pick.dataset.pick),hero=H.get($id('draftHero').value);if(!item||!hero)continue;
      const score=scoreItem(hero,item,$id('draftStyle').value,$id('draftNeed').value,owned).score;
      const badge=make('span','zip-score',String(Number(score.toFixed(2))));badge.append(make('small','','Heuristic score'));card.querySelector('h3').append(badge);
      if(card.classList.contains('best')&&!owned.includes(item.name))card.querySelector('h3').append(make('span','zip-mark','Best pick'));
    }
  }
  new MutationObserver(draftMarks).observe(results,{childList:true});draftMarks();
  // Single-chapter reader; keep original details and deep links so guide search and global search still work.
  const chapterRoot=$id('chapters'),learn=$id('learn'),toc=make('nav','zip-toc');toc.setAttribute('aria-label','Guide chapters');
  const shell=make('div','zip-learn-shell'),reader=make('div','zip-reader'),pager=make('div','zip-chapter-nav'),progress=make('p','zip-progress'),empty=make('p','notice','No chapters match. Try another search.');empty.hidden=true;
  chapterRoot.before(progress,shell);shell.append(toc,reader);reader.append(chapterRoot,empty,pager);
  const titles=chapters.map(c=>c.querySelector('summary>span:last-child')?.textContent.trim()||c.querySelector('summary').textContent.trim());
  const chapterButtons=[];
  for(const [label,start,end] of [['Start here',0,6],['Heroes',6,14],['More',14,18]]){
    toc.append(make('div','zip-deco',label));
    for(let i=start;i<Math.min(end,chapters.length);i++){
      const c=chapters[i],b=btn('',()=>go('learn/'+c.id));
      b.append(make('span','',String(i+1).padStart(2,'0')),make('span','',titles[i]),make('span','zip-read-check',''));b.dataset.chapter=c.id;toc.append(b);chapterButtons.push(b)
    }
  }
  let shown='';
  function showChapter(id,record=true){
    const query=$id('learnSearch').value.trim(),matchesList=chapters.filter(c=>!query||matches(query,c.textContent));
    const c=matchesList.find(c=>c.id===id)||matchesList[0];
    const read=new Set(state.readChapters||[]);
    if(c&&record&&!learn.hidden){read.add(c.id);state.readChapters=[...read];state.lastChapter=c.id;persist()}
    shown=c?.id||'';
    chapters.forEach(x=>{x.hidden=x!==c;x.open=x===c});
    chapterButtons.forEach(b=>{b.hidden=!matchesList.some(x=>x.id===b.dataset.chapter);b.setAttribute('aria-current',b.dataset.chapter===shown?'page':'false');b.querySelector('.zip-read-check').textContent=read.has(b.dataset.chapter)?'✓':''});
    progress.textContent=read.size+' of '+chapters.length+' read';
    empty.hidden=!!c;pager.replaceChildren();
    if(c){const i=chapters.indexOf(c),heading=c.querySelector('summary');if(!heading.querySelector('.zip-chapter-label')){const n=make('span','zip-deco zip-chapter-label','Chapter '+String(i+1).padStart(2,'0'));heading.prepend(n)}
      if(i>0)pager.append(btn('← '+titles[i-1],()=>go('learn/'+chapters[i-1].id)));
      if(i+1<chapters.length)pager.append(btn('Next: '+titles[i+1],()=>go('learn/'+chapters[i+1].id),'primary'));
    }
    artRefresh()
  }
  $id('learnSearch').oninput=()=>showChapter(shown,false);
  function syncLearn(){if(!learn.hidden){const id=location.hash.split('/')[1];showChapter(id||state.lastChapter||chapters[0]?.id,true)}}
  window.addEventListener('hashchange',syncLearn);
  if(!learn.hidden)syncLearn();else showChapter(state.lastChapter,false);
  window.addEventListener('companion-motion-change',()=>document.querySelectorAll('.fx-tilt').forEach(n=>n.style.removeProperty('transform')));
  // Overview content is rearranged, not rewritten or assigned invented values.
  const profile=$id('profileContent');
  function profilePanels(){
    const p=profile.querySelector('.proto-overview');if(!p||p.querySelector('.zip-gun'))return;
    const feel=p.querySelector('.feel-card'),barNode=p.querySelector('.bar'),hero=currentHero;if(!feel||!barNode||!hero)return;
    const gunPanel=make('div','zip-gun'),buildPanel=make('div','zip-build');
    gunPanel.append(make('h2','','The gun'));const gunHeading=feel.previousElementSibling;if(gunHeading?.tagName==='H3')gunHeading.hidden=true;
    feel.before(gunPanel);gunPanel.append(feel);
    const barHeading=barNode.previousElementSibling;if(barHeading?.tagName==='H3')barHeading.hidden=true;
    const labels=barNode.nextElementSibling;barNode.before(buildPanel);buildPanel.append(make('h2','','Build mix'),barNode);
    if(labels?.classList.contains('bar-label'))buildPanel.append(labels);
    const numbers=make('div','zip-numbers');hero.ratio.forEach((v,i)=>{const n=make('span','color-'+colors[i].toLowerCase(),cats[i]);n.prepend(make('strong','',v+'%'));numbers.append(n)});buildPanel.append(numbers);
    const see=p.querySelector('button[data-tab=builds]');if(see)buildPanel.append(see);
    p.append(make('h3','zip-deco','Common mistake'),make('p','',hero.tags.includes('Support')?'Do not spend every defensive ability before the enemy commits.':hero.tags.includes('Mobility')?'Do not exhaust movement tools just to enter a fight; keep an exit available.':hero.tags.includes('Tank / brawler')?'Do not mistake durability for invulnerability. Retreat before being surrounded.':'Avoid forcing fights while your key abilities are unavailable.'));
  }
  new MutationObserver(()=>queueMicrotask(profilePanels)).observe(profile,{childList:true});profilePanels();
  artRefresh();
})();
