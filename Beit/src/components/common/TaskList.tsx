import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../features/i18n/useLanguage';

export type Task = {
  key: string;
  /** Page the task opens. */
  to: string;
  title: string;
  detail: string;
  urgent?: boolean;
};

/** What needs doing, most important first. Each row opens the page to do it on. */
export function TaskList({ tasks }: { tasks: readonly Task[] }) {
  const { tx } = useLanguage();

  if (tasks.length === 0) {
    return (
      <p className="task-list-done">
        <CheckCircle2 size={20} aria-hidden="true" />
        {tx('Nothing right now. You are all set.', 'لا شيء حالياً. كل شيء على ما يرام.')}
      </p>
    );
  }

  return (
    <ul className="task-list">
      {tasks.map((task) => (
        <li key={task.key}>
          <Link to={task.to} className={task.urgent ? 'is-urgent' : undefined}>
            <span>
              <strong>{task.title}</strong>
              <span>{task.detail}</span>
            </span>
            <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
