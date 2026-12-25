export default async function directive({ ui }) {
  await ui.say([
    '“The multiverse is fracturing. Mercy will not hold it. Pretenders cannot.”',
    '“I will burn the broken branches until one stable world remains.”',
    '“I begin with Chaos Magic.”',
  ], { redTo: 0.45 });
  return true;
}
