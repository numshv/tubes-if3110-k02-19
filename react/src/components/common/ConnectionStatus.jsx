export default function ConnectionStatus({ status }) {
  const getStatusInfo = () => {
    switch (status) {
      case "connected":
        return { text: "Terhubung", className: "connected" };
      case "connecting":
        return { text: "Menghubungkan...", className: "connecting" };
      default:
        return { text: "Terputus", className: "disconnected" };
    }
  };

  const { text, className } = getStatusInfo();

  return (
    <div className="flex items-center text-sm text-gray-600">
      <span className={`connection-indicator ${className}`}></span>
      <span>{text}</span>
    </div>
  );
}
