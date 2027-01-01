import { useEffect, useRef, useState, type KeyboardEvent, type SubmitEvent } from 'react';
import { TEXTS } from '../i18n/languages';
import { execute, shortcuts, type Line, type TerminalData } from './commands';

interface Entry {
  id: number;
  input: string;
  lines: Line[];
}

export default function Terminal({ data }: { data: TerminalData }) {
  const texts = TEXTS[data.language];
  const [entries, setEntries] = useState<Entry[]>([]);
  const [value, setValue] = useState('');
  // Posición en el historial, contando desde el final. 0 es la línea que se está escribiendo.
  const [recall, setRecall] = useState(0);
  const history = useRef<string[]>([]);
  /** Lo que había a medio escribir al empezar a recorrer el historial. */
  const draft = useRef('');
  const nextId = useRef(1);
  const log = useRef<HTMLDivElement>(null);
  const last = useRef<HTMLDivElement>(null);

  // Muestra el principio de la última respuesta, que puede ser más alta que la pantalla.
  useEffect(() => {
    if (log.current && last.current)
      log.current.scrollTop = last.current.offsetTop - log.current.offsetTop;
  }, [entries]);

  const run = (input: string) => {
    if (!input.trim()) return;
    history.current.push(input);
    setRecall(0);
    const { lines, effect } = execute(input, data);
    if (effect === 'toggle-mode')
      document.querySelector<HTMLButtonElement>('[data-toggle-mode]')?.click();
    if (effect === 'clear') setEntries([]);
    else setEntries((previous) => [...previous, { id: nextId.current++, input, lines }]);
  };

  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    run(value);
    setValue('');
  };

  // Solo las flechas: el tabulador debe seguir sirviendo para salir de aquí.
  const browseHistory = (event: KeyboardEvent) => {
    const step = { ArrowUp: 1, ArrowDown: -1 }[event.key];
    // Con Mayús se selecciona texto, y al componer un carácter las flechas eligen cuál.
    if (!step || event.shiftKey || event.nativeEvent.isComposing) return;
    const position = Math.min(Math.max(recall + step, 0), history.current.length);
    if (position === recall) return;
    event.preventDefault();
    if (recall === 0) draft.current = value;
    setRecall(position);
    setValue(position === 0 ? draft.current : (history.current.at(-position) ?? ''));
  };

  return (
    <div className="terminal">
      <div className="screen" ref={log} role="log" aria-label={texts.terminalOutput} tabIndex={0}>
        <p>{texts.terminalWelcome}</p>
        {entries.map(({ id, input, lines }, i) => (
          <div key={id} ref={i === entries.length - 1 ? last : undefined}>
            <p className="echo">
              <span aria-hidden="true">&gt; </span>
              {input}
            </p>
            {lines.map(({ text, href, lang }, line) => (
              <p key={line}>
                {href ? (
                  <a href={href} lang={lang}>
                    {text}
                  </a>
                ) : (
                  text
                )}
              </p>
            ))}
          </div>
        ))}
      </div>
      <form className="prompt" onSubmit={submit}>
        <label htmlFor="command">{texts.terminalPrompt}</label>
        <input
          id="command"
          value={value}
          onChange={(event) => {
            setValue(event.target.value);
            setRecall(0); // Lo recuperado y cambiado pasa a ser texto nuevo.
          }}
          onKeyDown={browseHistory}
          autoCapitalize="none"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="send"
        />
        <button className="button" type="submit">
          {texts.terminalRun}
        </button>
      </form>
      <ul className="shortcuts" aria-label={texts.terminalShortcuts}>
        {shortcuts(data.language).map((command) => (
          <li key={command}>
            <button className="button" type="button" onClick={() => run(command)}>
              {command}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
