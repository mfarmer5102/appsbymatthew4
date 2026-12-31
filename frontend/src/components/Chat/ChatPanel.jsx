import { useCallback, useEffect, useRef, useState } from 'react';
import { FaPaperPlane, FaXmark } from 'react-icons/fa6';
import ChatMessage from './ChatMessage';
import { chatAPI } from '../../config/api';
import { usePortfolio, useSite } from '../../context/contexts';
import { MAX_QUESTION_LENGTH, SUGGESTED_QUESTIONS } from '../../lib/chat';
import spriteImage from '../../assets/sprite.png';
import './ChatPanel.css';

// Hard to guess, because the API answers with the earlier turns of this session in mind.
const newSessionId = () => `session_${crypto.randomUUID()}`;

const ChatPanel = () => {
  const { chat, openChat, closeChat, takeQuestion } = useSite();
  const { projects } = usePortfolio();
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [isWaiting, setIsWaiting] = useState(false);
  const [sessionId] = useState(newSessionId);
  const logRef = useRef(null);
  const inputRef = useRef(null);
  const launcherRef = useRef(null);
  const isWaitingRef = useRef(false);

  const ask = useCallback(async (text, { isRetry = false } = {}) => {
    const question = text.trim();
    if (!question || isWaitingRef.current) return;
    isWaitingRef.current = true;
    setIsWaiting(true);
    // A retry replaces the failed answer rather than asking the question twice on screen.
    setMessages((prev) => (isRetry ? prev.slice(0, -1) : [...prev, { role: 'user', content: question }]));

    let reply;
    try {
      const data = await chatAPI.sendMessage({ message: question, session_id: sessionId });
      if (data.error) throw new Error(data.message);
      reply = { role: 'assistant', content: data.message, sources: data.sources };
    } catch (error) {
      console.error('Chat failed:', error);
      reply = {
        role: 'assistant',
        content: error.response?.status === 429
          ? 'That was a lot of questions at once. Wait a minute, then try again.'
          : 'I could not get an answer just now.',
        retry: () => ask(question, { isRetry: true }),
      };
    }
    setMessages((prev) => [...prev, reply]);
    setIsWaiting(false);
    isWaitingRef.current = false;
  }, [sessionId]);

  // A question handed over from another part of the page.
  useEffect(() => {
    if (!chat.question) return;
    ask(chat.question);
    takeQuestion();
  }, [chat.question, ask, takeQuestion]);

  useEffect(() => {
    if (chat.isOpen) inputRef.current?.focus({ preventScroll: true });
  }, [chat.isOpen]);

  useEffect(() => {
    const log = logRef.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [messages, isWaiting, chat.isOpen]);

  const close = () => {
    closeChat();
    requestAnimationFrame(() => launcherRef.current?.focus({ preventScroll: true }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (isWaiting || !draft.trim()) return;
    ask(draft);
    setDraft('');
  };

  if (!chat.isOpen) {
    return (
      <button ref={launcherRef} type="button" className="chat-launcher" onClick={() => openChat()}>
        <span>Ask me</span>
        <img src={spriteImage} alt="" width="94" height="69" />
      </button>
    );
  }

  return (
    <section
      className="chat-panel"
      aria-label="Ask about Matthew's work"
      onKeyDown={(event) => { if (event.key === 'Escape') close(); }}
    >
      <header>
        <img src={spriteImage} alt="" width="68" height="50" />
        <h2>Ask about my work</h2>
        <button type="button" className="icon-button" onClick={close} aria-label="Close chat">
          <FaXmark aria-hidden="true" />
        </button>
      </header>

      <div className="chat-log" ref={logRef} role="log" tabIndex={0} aria-label="Conversation">
        <div className="chat-message from-assistant">
          <p>
            Hi, I&rsquo;m an AI assistant that knows Matthew&rsquo;s projects. Ask about one, and
            feel free to follow up.
          </p>
        </div>
        {messages.length === 0 && (
          <div className="chat-suggestions">
            {SUGGESTED_QUESTIONS.map((question) => (
              <button key={question} type="button" className="btn btn-small" onClick={() => ask(question)}>
                {question}
              </button>
            ))}
          </div>
        )}
        {messages.map((message, i) => (
          <ChatMessage
            key={i}
            message={message}
            projects={projects}
            onNavigate={() => { if (window.innerWidth <= 760) closeChat(); }}
          />
        ))}
        {isWaiting && (
          <div className="chat-message from-assistant chat-waiting" role="status">
            <span className="sr-only">Thinking</span><i /><i /><i />
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit}>
        <input
          ref={inputRef}
          type="text"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Ask about a project or skill"
          aria-label="Your question"
          maxLength={MAX_QUESTION_LENGTH}
          autoComplete="off"
        />
        <button type="submit" className="btn btn-primary" disabled={!draft.trim() || isWaiting} aria-label="Send">
          <FaPaperPlane aria-hidden="true" />
        </button>
      </form>
    </section>
  );
};

export default ChatPanel;
