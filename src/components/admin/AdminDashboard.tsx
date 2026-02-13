type Props = {
	onLogout?: () => void;
};

export default function AdminDashboard({ onLogout }: Props) {
	return (
		<div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-12">
			<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
				<div className="flex items-center justify-between mb-6">
					<h2 className="text-2xl font-bold text-gray-900">Admin Dashboard</h2>
					<button
						className="py-2 px-4 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors duration-200"
						onClick={() => onLogout && onLogout()}
					>
						Logout
					</button>
				</div>

				<div className="bg-white rounded-2xl shadow-xl p-6">
					<p className="text-gray-700">Welcome, admin — dashboard placeholder with consistent styling.</p>
				</div>
			</div>
		</div>
	);
}

