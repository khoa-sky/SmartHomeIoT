import React, { useRef, useState } from 'react';
import { Upload, Trash2 } from 'lucide-react';

const palettes = [
  ['Đồi xanh','#d7e4cc','#385e48','#ffe2a1'],
  ['Nắng sớm','#ffe3c1','#ad5d3e','#fff6c9'],
  ['Biển chiều','#c6dfe8','#31596f','#ffd998'],
  ['Núi tím','#e5daf0','#61517c','#fff0d4']
];

export function Avatar({ value, size=36 }) {
  if (typeof value === 'string' && value.startsWith('data:image/jpeg;base64,'))
    return <img alt="" className="portrait" width={size} height={size} src={value} />;
  const [,sky,hill,sun] = palettes[value] || palettes[0];
  return <svg width={size} height={size} className="portrait" viewBox="0 0 64 64" aria-hidden="true">
    <rect width="64" height="64" fill={sky}/><circle cx={value%2 ? 19 : 44} cy="19" r="10" fill={sun}/>
    <path d="M0 45 Q16 17 42 40 T80 40 V64 H0" fill={hill} opacity=".52"/>
    <path d="M0 44 Q19 54 35 41 T67 34 V64 H0" fill={hill}/>
  </svg>;
}

export default function ProfilePhoto({ value, save, name }) {
  const [draft, setDraft] = useState(value);
  const [message, setMessage] = useState('');
  const serial = useRef(0);
  function select(next) { serial.current++; setDraft(next); setMessage(''); }
  async function upload(event) {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    const id = ++serial.current;
    if (!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size > 5*1024*1024) {
      setMessage('Chọn ảnh JPG, PNG hoặc WebP tối đa 5 MB.'); return;
    }
    setMessage('Đang đọc ảnh…');
    try {
      const image = await createImageBitmap(file);
      try {
        if (serial.current !== id) return;
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 256;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#f6f1e9';
        ctx.fillRect(0,0,256,256);
        const side = Math.min(image.width,image.height);
        ctx.drawImage(image,(image.width-side)/2,(image.height-side)/2,side,side,0,0,256,256);
        select(canvas.toDataURL('image/jpeg',.88));
      } finally { image.close(); }
    } catch { if (id === serial.current) setMessage('Không đọc được ảnh. Hãy chọn ảnh khác.'); }
  }
  return <article className="aura-card photo-editor">
    <div className="user-line"><Avatar value={draft} size={72}/><div><h2>{name}</h2><p>Ảnh đại diện trên trình duyệt này</p></div></div>
    <div className="swatches">{palettes.map(([label], i) =>
      <button key={label} aria-label={label} aria-pressed={draft === i} onClick={() => select(i)}><Avatar value={i} size={40}/></button>)}
      <label className="upload-photo"><Upload size={17}/>Chọn ảnh<input aria-label="Chọn ảnh" type="file" accept="image/jpeg,image/png,image/webp" onChange={upload}/></label>
      {draft !== 0 && <button onClick={() => select(0)}><Trash2 size={16}/>Đặt lại</button>}
    </div>
    <p>JPG, PNG hoặc WebP · Tối đa 5 MB</p>
    {draft !== value && <div className="swatches"><button className="save-photo" onClick={() => {
      serial.current++;
      setMessage(save(draft) ? 'Đã lưu ảnh trên trình duyệt này.' : 'Không lưu được ảnh. Hãy kiểm tra bộ nhớ trình duyệt.');
    }}>Lưu ảnh</button><button onClick={() => select(value)}>Hủy</button></div>}
    <p role="status">{message}</p>
  </article>;
}
