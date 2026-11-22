export default function ChatText({ children }) {
  return String(children).split(/(\b\d[\d:./-]*\b)/g).map((part, index) => (
    /^\d/.test(part)
      ? <span className="numeric" key={`${index}-${part}`}>{part}</span>
      : part
  ))
}
