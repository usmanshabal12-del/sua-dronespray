export function DashboardSkeleton() {
  return (
    <div className="flex flex-col gap-gutter-lg animate-pulse">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-gutter-md">
        {[1, 2, 3, 4].map((n) => (
          <div
            key={n}
            className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-lg h-36 flex flex-col justify-between"
          >
            <div className="flex justify-between items-center">
              <div className="h-4 w-28 bg-light-surface-dim rounded" />
              <div className="h-10 w-10 bg-light-surface-container rounded-md" />
            </div>
            <div className="space-y-2">
              <div className="h-8 w-32 bg-light-surface-dim rounded" />
              <div className="h-4 w-40 bg-light-surface-container rounded" />
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-md">
        <div className="lg:col-span-7 bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-lg h-80" />
        <div className="lg:col-span-5 bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-lg h-80" />
      </div>
    </div>
  );
}

export function CardListSkeleton({ count = 3 }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-md animate-pulse">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-lg h-52 flex flex-col justify-between"
        >
          <div className="space-y-3">
            <div className="h-5 w-44 bg-light-surface-dim rounded" />
            <div className="h-4 w-32 bg-light-surface-container rounded" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="h-12 bg-light-surface-container rounded-md" />
            <div className="h-12 bg-light-surface-container rounded-md" />
          </div>
          <div className="h-9 bg-light-surface-dim rounded-md" />
        </div>
      ))}
    </div>
  );
}
