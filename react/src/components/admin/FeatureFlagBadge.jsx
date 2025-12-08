export default function FeatureFlagBadge({ featureName, isEnabled }) {
  const getFeatureLabel = (name) => {
    const labels = {
      auction_enabled: "Auction",
      chat_enabled: "Chat",
      checkout_enabled: "Checkout",
    };
    return labels[name] || name;
  };

  return (
    <span
      className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${
        isEnabled
          ? "bg-green-100 text-green-800"
          : "bg-red-100 text-red-800"
      }`}
    >
      {getFeatureLabel(featureName)}
    </span>
  );
}
