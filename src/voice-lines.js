// Hero voices for the Dad Jokes (Dec 15, Rami: "add the audio of the jokes back in, different for each character").
// Each hero reads every joke in their own ElevenLabs voice (script: docs/audio/elevenlabs-voice-script.md).
// Clips live in assets/audio/voice/<hero>/, named by batch and order: artie_B_office_03.mp3 is the 3rd office joke.
// VoiceLines.play(heroId, line) plays the clip that matches the speech bubble. It returns false when there is
// no clip for that line (a joke added later, say), so the caller can fall back to the browser's robot voice.
window.VoiceLines = (function () {
  // Which voice each playable hero uses.
  const HERO_VOICE = { officeWorker: "artie", photographer: "dale", gradStudent: "grad", coldWarCowboy: "ben" };
  // Recording batches, in the same order as the joke lists in src/data/weapons.js.
  const BATCHES = [
    ["A_general", J => J.lines],
    ["B_office", J => J.linesByStage && J.linesByStage.office],
    ["C_hospital", J => J.linesByStage && J.linesByStage.hospital],
    ["D_home", J => J.linesByStage && J.linesByStage.home],
    ["E_social", J => J.linesByStage && J.linesByStage.social],
    ["F_senior", J => J.linesByStage && J.linesByStage.senior],
    ["G_eighty", J => J.seniorLines],
    ["H_jokes", J => J.linesByHero && J.linesByHero.coldWarCowboy, "ben"] // only Ben recorded his own jokes
  ];
  let map = null;
  function build() {
    map = {};
    const J = window.WEAPONS && WEAPONS.dadJoke;
    if (!J) return;
    for (const v of Object.values(HERO_VOICE)) {
      map[v] = {};
      for (const [batch, pick, only] of BATCHES) {
        if (only && only !== v) continue;
        (pick(J) || []).forEach((text, i) => {
          if (!map[v][text]) map[v][text] = `assets/audio/voice/${v}/${v}_${batch}_${String(i + 1).padStart(2, "0")}.mp3`;
        });
      }
    }
  }
  function clipFor(heroId, text) {
    if (!map) build();
    const v = HERO_VOICE[heroId] || "artie";
    return (map[v] && map[v][text]) || null;
  }
  function play(heroId, text, onFail) {
    const url = clipFor(heroId, text);
    if (!url || typeof playVoiceClip !== "function") return false;
    return playVoiceClip(url + "?v=" + (window.VOICE_VER || 1), onFail);
  }
  return { play, clipFor, HERO_VOICE };
})();
