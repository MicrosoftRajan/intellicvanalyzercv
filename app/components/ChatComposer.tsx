import { useMemo, useState, type FormEvent } from "react";

export default function ChatComposer({
  placeholder,
  disabled,
  onSend,
}: {
  placeholder?: string;
  disabled?: boolean;
  onSend: (text: string) => Promise<void> | void;
}) {
  const [text, setText] = useState("");

  const canSend = useMemo(() => {
    return !disabled && text.trim().length > 0;
  }, [disabled, text]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!canSend) return;
    const value = text.trim();
    setText("");
    await onSend(value);
  };

  return (
    <form onSubmit={submit} className="w-full flex flex-row gap-3 items-end">
      <div className="flex-1">
        <textarea
          rows={3}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={placeholder ?? "Type your answer..."}
          disabled={disabled}
        />
      </div>
      <button
        type="submit"
        className="primary-button w-fit px-6 py-3 disabled:opacity-50 disabled:cursor-not-allowed"
        disabled={!canSend}
      >
        Send
      </button>
    </form>
  );
}

