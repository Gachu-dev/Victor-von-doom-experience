export default async function alliance({ fx, ui }) {
  await ui.say(
    ['As colliding skies tear realities apart, Doom steps forward in peace—offering Reed Richards and the heroes of the surviving worlds a way out. Together, they build the Incursion Cannons.'],
    {
      mode: 'chronicle',
      header: 'THE FALSE SAVIOR // THE ALLIANCE',
    }
  );
  await ui.say(
    ['Stand with me. Together, our cannons will save what remains.'],
    { speaker: 'DOOM' }
  );
  fx.play('dragChains');
  await ui.say(
    ['Then Reed looked past the math and saw the truth. The one who tore the World Tree open was standing right beside them. Before Richards could warn his wife, emerald chains dragged him into the dark.'],
    { mode: 'chronicle' }
  );
  return true;
}
