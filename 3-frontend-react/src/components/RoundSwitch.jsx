import React from 'react';
import { LoaderCircle } from 'lucide-react';

export default function RoundSwitch({ label, checked, disabled, waiting, onChange, small }) {
  return <button type="button" role="switch" aria-label={label} aria-checked={checked}
    aria-busy={!!waiting} disabled={disabled} onClick={onChange}
    className={'round-switch' + (small ? ' small' : '')}>
    <span className="switch-track"><span className="switch-thumb">
      {waiting && <LoaderCircle className="control-spin" size={16} aria-hidden />}
    </span></span>
  </button>;
}
