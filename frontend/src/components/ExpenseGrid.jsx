import React, { useState } from 'react';
import ExpenseBreakdownModal from './ExpenseBreakdownModal';

const ExpenseGrid = ({
    year,
    month,
    categories,
    aggregatedExpenses,
    banks,
    cashBalance,
    token,
    onRefresh,
    onAddExpense,
    onDeleteExpense,
    onUpdateExpense
}) => {
    const [showBreakdown, setShowBreakdown] = useState(false);
    const [selectedCell, setSelectedCell] = useState(null);

    const daysInMonth = new Date(year, month, 0).getDate();
    const monthName = new Date(year, month - 1).toLocaleString('default', { month: 'short' });

    const getTotal = (date, category) => {
        const item = aggregatedExpenses.find(
            exp => exp.date === date && exp.category === category
        );
        return item ? item.total : 0;
    };

    const getCount = (date, category) => {
        const item = aggregatedExpenses.find(
            exp => exp.date === date && exp.category === category
        );
        return item ? item.count : 0;
    };

    const handleCellClick = (category, date) => {
        setSelectedCell({ category, date });
        setShowBreakdown(true);
    };

    const getDailyTotal = (date) => {
        return aggregatedExpenses
            .filter(exp => exp.date === date)
            .reduce((sum, exp) => sum + exp.total, 0);
    };

    return (
        <div className="bg-white rounded-lg shadow-md overflow-hidden">
            <div className="overflow-x-auto">
                <table className="w-full border-collapse min-w-max">
                    <thead>
                        <tr>
                            <th className="sticky left-0 z-20 bg-gray-800 text-white p-3 text-left font-semibold min-w-[120px]">
                                Category
                            </th>
                            {Array.from({ length: daysInMonth }, (_, i) => i + 1).map(day => (
                                <th key={day} className="bg-blue-500 text-white p-2 text-center text-sm font-medium min-w-[60px]">
                                    <div>{day}</div>
                                    <div className="text-xs opacity-90">{monthName}</div>
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {categories.map((category, catIndex) => (
                            <tr key={category} className={catIndex % 2 === 0 ? 'bg-gray-50' : 'bg-white'}>
                                <td className="sticky left-0 z-10 bg-gray-100 p-3 font-semibold text-gray-700 border-r border-gray-300">
                                    {category}
                                </td>
                                {Array.from({ length: daysInMonth }, (_, i) => i + 1).map(day => {
                                    const total = getTotal(day, category);
                                    const count = getCount(day, category);
                                    const hasExpense = total > 0;

                                    return (
                                        <td
                                            key={day}
                                            onClick={() => handleCellClick(category, day)}
                                            className={`p-2 text-center cursor-pointer border border-gray-200 transition-all hover:bg-blue-50 hover:scale-105 ${hasExpense ? 'bg-green-50' : ''
                                                }`}
                                        >
                                            {hasExpense && (
                                                <div className="flex flex-col items-center gap-1">
                                                    <span className="text-sm font-semibold text-green-700">
                                                        ₹{total.toFixed(0)}
                                                    </span>
                                                    {count > 1 && (
                                                        <span className="bg-orange-500 text-white text-xs px-2 py-0.5 rounded-full font-bold">
                                                            {count}
                                                        </span>
                                                    )}
                                                </div>
                                            )}
                                        </td>
                                    );
                                })}
                            </tr>
                        ))}

                        {/* Daily Total Row */}
                        <tr className="bg-yellow-100 font-bold">
                            <td className="sticky left-0 z-10 bg-yellow-200 p-3 text-gray-800 border-r border-gray-300">
                                Daily Total
                            </td>
                            {Array.from({ length: daysInMonth }, (_, i) => i + 1).map(day => {
                                const dailyTotal = getDailyTotal(day);
                                return (
                                    <td key={day} className="p-2 text-center border border-gray-300 text-yellow-900">
                                        {dailyTotal > 0 ? `₹${dailyTotal.toFixed(0)}` : ''}
                                    </td>
                                );
                            })}
                        </tr>
                    </tbody>
                </table>
            </div>

            {showBreakdown && selectedCell && (
                <ExpenseBreakdownModal
                    year={year}
                    month={month}
                    category={selectedCell.category}
                    date={selectedCell.date}
                    banks={banks}
                    cashBalance={cashBalance}
                    token={token}
                    onClose={() => {
                        setShowBreakdown(false);
                        setSelectedCell(null);
                    }}
                    onRefresh={onRefresh}
                    onAddExpense={onAddExpense}
                    onDeleteExpense={onDeleteExpense}
                    onUpdateExpense={onUpdateExpense}
                />
            )}
        </div>
    );
};

export default ExpenseGrid;
