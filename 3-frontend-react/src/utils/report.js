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

export function duration(seconds) {
  if (!Number.isFinite(seconds)) return '—';
  const n = Math.floor(seconds);
  if (n < 60) return n === 0 && seconds > 0 ? '< 1 giây' : n+' giây';
  if (n < 3600) return Math.floor(n/60)+' phút '+(n%60)+' giây';
  return Math.floor(n/3600)+' giờ '+Math.floor(n%3600/60)+' phút';
}
export function inGroup(item, filter) {
  switch(filter) {
    case 'ALL': return true;
    case 'SAFETY': return item.category==='BAO_CHAY'||item.source==='Bảo vệ máy bơm'||['NETWORK','KET_NOI','MQTT'].includes(item.category);
    case 'GARDEN': return ['GIAN_PHOI','TUOI_CAY'].includes(item.category) ||
      (item.category==='DIEU_KHIEN' && /giàn phơi|tưới/.test(item.message));
    case 'DEVICES': return ['DEN','GIAN_PHOI','TUOI_CAY','DIEU_KHIEN','PIR'].includes(item.category);
    case 'LIGHT': return ['DEN','PIR'].includes(item.category) ||
      (item.category==='DIEU_KHIEN' && item.message.includes('đèn'));
    default: return item.category===filter;
  }
}
