import ChatText from './ChatText'

export default function ChatBubble({ content, streaming = false }) {
  return (
    <p className={`chat-message__text${streaming ? ' is-streaming' : ''}`}>
      <ChatText>{content}</ChatText>
      {streaming && <span className="chat-message__caret" aria-hidden="true" />}
    </p>
  )
}
