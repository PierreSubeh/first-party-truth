import CopyButton from './copy-button';

export default function CodeBlock({ code, label }: { code: string; label?: string }) {
  return (
    <div className="code-wrap">
      {label ? <span className="code-label">{label}</span> : null}
      <pre className="code">
        <code>{code}</code>
      </pre>
      <CopyButton text={code} />
    </div>
  );
}
