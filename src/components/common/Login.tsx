type Props = {
	onSelectRole: (role: 'guest' | 'driver' | 'admin') => void;
};

export default function Login({ onSelectRole }: Props) {
	return (
		<div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center">
			<div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-24 w-full">
				<div className="text-center">
					<div className="flex justify-center mb-6">
						<div className="bg-blue-600 p-4 rounded-full">
							<svg className="h-10 w-10 text-white" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
						</div>
					</div>

					<h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">Welcome to SmartCommute Lite</h1>
					<p className="text-lg text-gray-600 mb-8">Choose how you'd like to continue</p>

					<div className="bg-white rounded-2xl shadow-xl p-8 max-w-md mx-auto">
						<div className="space-y-4">
							<button
								className="w-full bg-blue-600 text-white py-3 rounded-lg text-lg font-semibold hover:bg-blue-700 transition-colors duration-200 flex items-center justify-center"
								onClick={() => onSelectRole('guest')}
							>
								Continue as Guest
							</button>

							<button
								className="w-full bg-green-600 text-white py-3 rounded-lg text-lg font-semibold hover:bg-green-700 transition-colors duration-200 flex items-center justify-center"
								onClick={() => onSelectRole('driver')}
							>
								Driver Login
							</button>

							<button
								className="w-full bg-gray-800 text-white py-3 rounded-lg text-lg font-semibold hover:bg-gray-900 transition-colors duration-200 flex items-center justify-center"
								onClick={() => onSelectRole('admin')}
							>
								Admin Login
							</button>
						</div>
					</div>
				</div>
			</div>
		</div>
	);
}

