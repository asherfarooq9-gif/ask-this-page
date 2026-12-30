// A server component. The facts below it still arrive as plain HTML; the chat starts in the browser.
import { AskWidget } from '@/components/AskWidget';

export default function Home() {
  return <AskWidget />;
}
