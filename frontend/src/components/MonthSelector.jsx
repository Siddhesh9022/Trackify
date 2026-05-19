import React from 'react';

const MonthSelector = ({ currentYear, currentMonth, onMonthChange }) => {
    const months = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'
    ];

    const years = Array.from({ length: 10 }, (_, i) => new Date().getFullYear() - 5 + i);

    return (
        <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex flex-wrap gap-4 items-center justify-center">
                <div className="flex items-center gap-2">
                    <label className="font-semibold text-gray-700">Month:</label>
                    <select
                        value={currentMonth}
                        onChange={(e) => onMonthChange(currentYear, parseInt(e.target.value))}
                        className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none bg-white"
                    >
                        {months.map((month, index) => (
                            <option key={index} value={index + 1}>
                                {month}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="flex items-center gap-2">
                    <label className="font-semibold text-gray-700">Year:</label>
                    <select
                        value={currentYear}
                        onChange={(e) => onMonthChange(parseInt(e.target.value), currentMonth)}
                        className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none bg-white"
                    >
                        {years.map((year) => (
                            <option key={year} value={year}>
                                {year}
                            </option>
                        ))}
                    </select>
                </div>
            </div>
        </div>
    );
};

export default MonthSelector;
