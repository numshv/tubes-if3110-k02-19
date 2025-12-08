export default function RoleFilter({ selectedRole, onRoleChange }) {
  return (
    <div className="flex items-center gap-2">
      <label htmlFor="role-filter" className="text-sm font-medium text-gray-700 whitespace-nowrap">
        Filter Role:
      </label>
      <select
        id="role-filter"
        value={selectedRole}
        onChange={(e) => onRoleChange(e.target.value)}
        className="block w-full sm:w-auto px-3 py-2 border border-gray-300 rounded-lg bg-white text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
      >
        <option value="">Semua Role</option>
        <option value="BUYER">Buyer</option>
        <option value="SELLER">Seller</option>
      </select>
    </div>
  );
}
