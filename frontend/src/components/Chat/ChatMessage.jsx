import { Link } from 'react-router-dom';
import { parseInline, parseMarkdown } from '../../lib/markdown';

const Inline = ({ text }) =>
  parseInline(text).map((token, i) => {
    if (token.type === 'bold') return <strong key={i}>{token.text}</strong>;
    if (token.type === 'code') return <code key={i}>{token.text}</code>;
    if (token.type === 'link') {
      return <a key={i} href={token.href} target="_blank" rel="noopener noreferrer">{token.text}</a>;
    }
    return token.text;
  });

const Markdown = ({ source }) =>
  parseMarkdown(source).map((block, i) => {
    if (block.type === 'heading') return <p key={i}><strong>{block.text}</strong></p>;
    if (block.type === 'list') {
      const List = block.ordered ? 'ol' : 'ul';
      return (
        <List key={i} start={block.ordered ? block.start : undefined}>
          {block.items.map((item, j) => <li key={j}><Inline text={item} /></li>)}
        </List>
      );
    }
    return <p key={i}><Inline text={block.text} /></p>;
  });

const ChatMessage = ({ message, projects, onNavigate }) => {
  const isUser = message.role === 'user';

  return (
    <div className={`chat-message ${isUser ? 'from-user' : 'from-assistant'}`}>
      <span className="sr-only">{isUser ? 'You: ' : 'Assistant: '}</span>
      {isUser ? <p>{message.content}</p> : <Markdown source={message.content} />}
      {message.sources?.length > 0 && (
        <div className="chat-sources">
          <span>Related projects</span>
          {message.sources.map((source) => {
            const project = projects.find((item) => item.title === source.title);
            return project ? (
              <Link key={source.title} to={`/applications/${project.application_key}`} onClick={onNavigate}>
                {source.title}
              </Link>
            ) : (
              <a key={source.title} href={source.link} target="_blank" rel="noopener noreferrer">{source.title}</a>
            );
          })}
        </div>
      )}
      {message.retry && (
        <button type="button" className="text-button" onClick={message.retry}>Try again</button>
      )}
    </div>
  );
};

export default ChatMessage;
