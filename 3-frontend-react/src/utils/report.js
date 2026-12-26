export const vietnamDay = (date = new Date()) => new Date(date.getTime() + 7 * 3600000).toISOString().slice(0,10);
export const dayBefore = (day, offset) => new Date(Date.parse(day) - offset * 86400000).toISOString().slice(0,10);
export const searchText = value => value.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replaceAll('đ','d').trim();
export function average(points, key) {
  const total = points.reduce((sum,p) => sum + p.count,0);
  return total ? points.reduce((sum,p) => sum + p[key] * p.count,0) / total : null;
}
export function reportTime(timestamp, mode = 'full') {
  const d = new Date(timestamp);
  const day = vietnamDay(d).split('-').reverse();
  const time = new Date(d.getTime()+7*3600000).toISOString().slice(11,19);
  if (mode === 'day') return day.slice(0,2).join('/');
  if (mode === 'hour') return time.slice(0,5);
  if (mode === 'both') return time.slice(0,5) + ' · ' + day.slice(0,2).join('/');
  return time + ' · ' + day.slice(0,day[2] === vietnamDay().slice(0,4) ? 2 : 3).join('/');
}
