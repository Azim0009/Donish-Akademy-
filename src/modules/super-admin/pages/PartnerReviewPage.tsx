import { useTranslation } from 'react-i18next';
import { FiCheck } from 'react-icons/fi';
import { PartnerReviewList } from '@/modules/partner/components/PartnerReviewList';
import { usePartnerReviewQueue } from '@/modules/partner/api/partnerReviewApi';
import { Card, EmptyState, ErrorState, Loader, PageHeader } from '@/shared/ui';

/** SuperAdmin проверяет курсы онлайн-партнёров (офлайн-партнёров проверяет директор филиала) */
export default function PartnerReviewPage() {
  const { t } = useTranslation();
  const { data, isLoading, isError, error, refetch } = usePartnerReviewQueue();
  if (isLoading) return <Loader />;
  if (isError || !data) return <ErrorState onRetry={refetch} error={error} />;
  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-3 sm:gap-6">
      <PageHeader title={t('pages.superAdmin.partnerReview')} description={t('partnerReview.superHint')} />
      {data.length === 0 ? (
        <Card className="p-4 sm:p-6">
          <EmptyState icon={<FiCheck />} title={t('review.empty')} />
        </Card>
      ) : (
        <PartnerReviewList items={data} />
      )}
    </div>
  );
}
