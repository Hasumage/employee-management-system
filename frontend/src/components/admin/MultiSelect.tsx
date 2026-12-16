import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { Icon } from '../Icon';
import s from './admin.module.css';

export function MultiSelect({label, options, values, onChange}:{
  label:string; options:readonly string[]; values:string[]; onChange:(values:string[])=>void;
}){
  const [open,setOpen]=useState(false);
  const root=useRef<HTMLDivElement>(null);
  const trigger=useRef<HTMLButtonElement>(null);
  const panel=useRef<HTMLDivElement>(null);
  const id=useId();
  useEffect(()=>{
    if(!open)return;
    function dismiss(event:PointerEvent){
      if(event.target instanceof Node && !root.current?.contains(event.target))setOpen(false);
    }
    document.addEventListener('pointerdown',dismiss);
    return ()=>document.removeEventListener('pointerdown',dismiss);
  },[open]);
  function moveFocus(e:KeyboardEvent<HTMLDivElement>){
    if(e.key==='Escape' && open){
      e.preventDefault();e.stopPropagation();setOpen(false);trigger.current?.focus();return;
    }
    const items=Array.from(panel.current?.querySelectorAll('input')??[]);
    if(!items.length)return;
    const index=items.indexOf(e.target as HTMLInputElement);
    let next:number;
    switch(e.key){
      case 'ArrowDown': next=(index+1)%items.length;break;
      case 'ArrowUp': next=index<=0?items.length-1:index-1;break;
      case 'Home': if(!open)return;next=0;break;
      case 'End': if(!open)return;next=items.length-1;break;
      default:return;
    }
    e.preventDefault();
    if(!open){setOpen(true);requestAnimationFrame(()=>items[next].focus());}
    else items[next].focus();
  }
  const selected=options.filter(option=>values.includes(option));
  return <div ref={root} className={s.multiSelect} onKeyDown={moveFocus}
    onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setOpen(false);}}>
    <label id={id+'-label'} htmlFor={id}>{label}</label>
    <button id={id} type="button" ref={trigger} aria-expanded={open} aria-controls={id+'-panel'}
      aria-labelledby={id+'-label '+id+'-value'} onClick={()=>setOpen(!open)}>
      <span id={id+'-value'}>{selected.length ? selected.join(', ') : 'Выберите значения'}</span><Icon name="chevron" size={16}/>
    </button>
    <div ref={panel} id={id+'-panel'} role="group" aria-labelledby={id+'-label'} hidden={!open} className={s.multiPanel}>
      {options.map(option=><label key={option}><input type="checkbox" checked={values.includes(option)}
        onChange={e=>onChange(e.target.checked?[...values,option]:values.filter(v=>v!==option))}/>{option}</label>)}
    </div>
  </div>;
}
