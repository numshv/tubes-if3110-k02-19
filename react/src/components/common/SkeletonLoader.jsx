export default function SkeletonLoader({ type = "default" }) {
  if (type === "chatItem") {
    return (
      <div className="flex items-center gap-3 animate-pulse">
        <div className="w-12 h-12 rounded-full bg-gray-200"></div>
        <div className="flex-1">
          <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
          <div className="h-3 bg-gray-200 rounded w-1/2"></div>
        </div>
      </div>
    );
  }

  if (type === "message") {
    return (
      <div className="flex animate-pulse mb-2">
        <div className="bg-gray-200 rounded-2xl px-4 py-3 max-w-[70%]">
          <div className="h-4 bg-gray-300 rounded w-40 mb-2"></div>
          <div className="h-3 bg-gray-300 rounded w-16"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-pulse">
      <div className="h-4 bg-gray-200 rounded w-full mb-2"></div>
      <div className="h-4 bg-gray-200 rounded w-3/4"></div>
    </div>
  );
}
