# DAS Legacy Combat UI 0.45.0

2014 release tested on 14 December 2026. Keep the original module ID to preserve layouts and settings. Install only one Combat UI edition. See the repository README for installation.

## Rules and integration

- Core owns spending, range, reaction prompts and spell eligibility. The bar asks Core about the selected hand and displays a bonus action for qualifying two-weapon attacks. A secondary weapon that does not qualify can still be used as an ordinary attack.
- GM Inspiration controls change native character Inspiration. Bardic Inspiration remains distinct. Surprise appears in initiative. Party indicators ignore disabled and suppressed effects.
- The bar preserves automatic ritual casting and passes slot-free consumption before validation. For a single-class wizard's untagged spellbook ritual, the bar asks Core to check a temporary class-linked copy. The saved spell is unchanged. Associate spells explicitly for multiclass characters.
- Legacy Core and dnd5e Legacy rules are required. Leave Midi-QOL disabled. The UI does not change world rules, character advancements or the Core installation.

## Verification

Foundry 14.370, dnd5e 6.1.2, public Janner3D/dnd5e-combat 0.304.0 installed through Setup. Synthetic local world with separate GM and player browser sessions. Only Core and Combat UI enabled.

- 520 tests passed in 53 files, no skips. ESLint clean. Included Core reference and dnd5e stylesheet checks.
- Verified party Inspiration toggles, initiative and end turn, Dash, weapon assignments, Shortsword then Dagger, action costs and spent states on the bar. Checked matching damage on both clients after the GM reaction window.
- Under simulated latency, checked occupied-hand warning, Haste concentration and AC, restricted Dash versus Dodge and lethargy after concentration ended.
- Healing Word blocked Cure Wounds and allowed Fire Bolt. Verified healing, damage and slot values on both clients.
- Switched to Modern rules and verified no UI on either client. Restored Legacy rules and rechecked both clients and offhand tooltips.
- A class-linked, unprepared Detect Magic cast from the bar outside combat with zero slots. Both clients showed concentration and the effect with no override dialog.
- Preparing the same spell with slots available restored the choice. Selecting a slot spent exactly one.

This run used simulated latency only. No production world or third-party module combinations were tested. The UI supplies Core 0.304.0's four perception and waiting glyphs from the installed Foundry 14 solid font. Both clients loaded the alias during the untagged wizard ritual retest.
