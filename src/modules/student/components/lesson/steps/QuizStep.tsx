import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useMutation } from '@tanstack/react-query';
import clsx from 'clsx';
import { FiCheck, FiX } from 'react-icons/fi';
import { getApiErrorMessage } from '@/core/api/axiosClient';
import type { QuizQuestion, QuizResult } from '@/core/types/models';
import { Button, toast } from '@/shared/ui';
import { learningApi } from '../../../api/learningApi';

/**
 * Мини-тест урока (выбор одного ответа).
 * Ответы проверяет сервер. Не сдал — видно только «верно/неверно» по каждому вопросу;
 * правильные варианты сервер присылает лишь после сдачи (иначе ключ можно подсмотреть и пересдать).
 */
export function QuizStep({
  lessonId,
  questions,
  onPassed,
}: {
  lessonId: string;
  questions: QuizQuestion[];
  onPassed: (score: number) => void;
}) {
  const { t } = useTranslation();
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [result, setResult] = useState<QuizResult | null>(null);

  const check = useMutation({
    mutationFn: () => learningApi.checkQuiz(lessonId, answers),
    onSuccess: (r) => {
      setResult(r);
      if (r.passed) onPassed(r.score);
    },
    onError: (e) => toast(getApiErrorMessage(e), 'error'),
  });

  const allAnswered = questions.every((q) => answers[q.id] !== undefined);

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      {questions.map((q, qi) => (
        <fieldset key={q.id}>
          <legend className="mb-3 font-medium">
            <span className="mr-2 text-muted">{qi + 1}.</span>
            {q.question}
          </legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {q.options.map((opt, i) => {
              const selected = answers[q.id] === i;
              const correct =
                result !== null && (i === result.correct[q.id] || (selected && result.right[q.id]));
              const wrong = result !== null && selected && !result.right[q.id];
              return (
                <label
                  key={opt}
                  className={clsx(
                    'flex cursor-pointer items-center gap-3 rounded-ctl border px-4 py-3 text-sm transition-colors',
                    correct ? 'border-brand bg-brand-soft' : wrong ? 'border-danger bg-danger-soft' : selected ? 'border-brand' : 'border-line hover:bg-sunken',
                    result && 'cursor-default',
                  )}
                >
                  <input
                    type="radio"
                    name={q.id}
                    disabled={result !== null}
                    checked={selected}
                    onChange={() => setAnswers((a) => ({ ...a, [q.id]: i }))}
                    className="h-4 w-4 accent-[rgb(var(--c-brand))]"
                  />
                  <code className="flex-1">{opt}</code>
                  {correct && <FiCheck className="text-brand-strong" />}
                  {wrong && <FiX className="text-danger" />}
                </label>
              );
            })}
          </div>
        </fieldset>
      ))}

      {result === null ? (
        <Button
          className="self-start"
          disabled={!allAnswered}
          loading={check.isPending}
          onClick={() => check.mutate()}
        >
          {t('lesson.checkQuiz')}
        </Button>
      ) : (
        <div className={clsx('flex flex-wrap items-center gap-4 rounded-card p-4', result.passed ? 'bg-brand-soft' : 'bg-amber-soft')}>
          <p className="h-display text-lg">{t('lesson.quizResult', { score: result.score, total: result.total })}</p>
          <p className="text-sm">{result.passed ? t('lesson.quizPassed') : t('lesson.quizFailed')}</p>
          {!result.passed && (
            <Button variant="secondary" size="sm" onClick={() => { setResult(null); setAnswers({}); }}>
              {t('lesson.tryAgain')}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
