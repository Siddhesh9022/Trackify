import React from 'react';

const Loader = ({ visible = false, text = 'Loading...' }) => {
    if (!visible) return null;

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-40">
            <div className="bg-white rounded-lg p-6 flex flex-col items-center gap-4">
                <div className="w-12 h-12 border-4 border-blue-200 border-t-blue-500 rounded-full animate-spin"></div>
                <p className="text-gray-700 font-medium">{text}</p>
            </div>
        </div>
    );
};

export default Loader;
