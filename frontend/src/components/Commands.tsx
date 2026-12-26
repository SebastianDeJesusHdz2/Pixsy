import React, {useEffect, useRef, useState} from 'react';

export type Command = [string, () => void, string?];
const normalize = (text:string) => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');

export function Commands({items, close}:{items:Command[],close:()=>void}) {
  const [query, setQuery] = useState('');
  const [index,setIndex] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const matches = items.filter(([label])=>normalize(query).trim().split(/\s+/).every(word=>normalize(label).includes(word)));
  useEffect(()=>{dialog.current?.showModal();},[]);
  useEffect(()=>{dialog.current?.querySelector('[aria-selected=true]')?.scrollIntoView({block:'nearest'});},[index,query]);
  function run(item?:Command) { if (item) { close(); item[1](); } }
  return <dialog ref={dialog} className="commands" onCancel={close} aria-label="Comandos"
    onClick={e=>{if(e.target===dialog.current) close();}}
    onKeyDown={e=>{
      e.stopPropagation();
      if (e.key==='Enter') {e.preventDefault(); run(matches[index]);}
      if (matches.length && ['ArrowDown','ArrowUp'].includes(e.key)) {
        e.preventDefault();
        setIndex((index+(e.key==='ArrowDown'?1:-1)+matches.length)%matches.length);
      }
    }}>
    <div>
      <input autoFocus placeholder="Buscar herramientas y acciones…" aria-label="Buscar comandos"
        value={query} onChange={e=>{setQuery(e.target.value);setIndex(0);}}/>
      <section role="listbox">
        {matches.map((item,i)=><button key={item[0]} tabIndex={-1} role="option" aria-selected={i===index}
          onClick={()=>run(item)}>{item[0]}<kbd>{item[2]}</kbd></button>)}
        {!matches.length && <p>Sin resultados</p>}
      </section>
      <footer>↑ ↓ Elegir　 ↵ Ejecutar　 Esc Cerrar</footer>
    </div>
  </dialog>;
}
