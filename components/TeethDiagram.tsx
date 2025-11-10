import React from 'react';

const ToothIcon = ({ isSelected, readOnly }: { isSelected: boolean; readOnly?: boolean }) => (
    <svg width="24" height="40" viewBox="0 0 28 48" fill="none" xmlns="http://www.w3.org/2000/svg" className={`transition-colors duration-200 ${isSelected ? 'text-blue-500' : 'text-gray-300'} ${!readOnly ? 'hover:text-gray-400' : ''}`}>
        <path d="M6 13C6 11.3431 7.34315 10 9 10H19C20.6569 10 22 11.3431 22 13V24C22 26.2091 20.2091 28 18 28H10C7.79086 28 6 26.2091 6 24V13Z" fill="currentColor" stroke="#6b7280" strokeWidth="1.5" />
        <path d="M9 28C9 28 8 38 11 40.5C14 43 14 43 17 40.5C20 38 19 28 19 28" stroke="#6b7280" strokeWidth="1.5" strokeLinecap="round" />
        <rect x="7" y="6" width="14" height="4" rx="2" fill="currentColor" stroke="#6b7280" strokeWidth="1.5" />
    </svg>
);


const Tooth: React.FC<{ number: number; isSelected: boolean; onToggle: (number: number) => void; readOnly?: boolean; }> = ({ number, isSelected, onToggle, readOnly }) => {
    return (
        <div className={`flex flex-col items-center group ${!readOnly ? 'cursor-pointer' : ''}`} onClick={() => !readOnly && onToggle(number)}>
            <span className={`text-xs font-semibold ${isSelected ? 'text-blue-600' : 'text-gray-500'} ${!readOnly ? 'group-hover:text-gray-700' : ''}`}>{number}</span>
            <ToothIcon isSelected={isSelected} readOnly={readOnly} />
        </div>
    );
};

interface TeethDiagramProps {
    selectedTeeth: number[];
    onSelectionChange?: (teeth: number[]) => void;
    title?: string;
    readOnly?: boolean;
}

const upperJawRight = [1, 2, 3, 4, 5, 6, 7, 8];
const upperJawLeft = [9, 10, 11, 12, 13, 14, 15, 16];
const lowerJawLeft = [17, 18, 19, 20, 21, 22, 23, 24];
const lowerJawRight = [25, 26, 27, 28, 29, 30, 31, 32];

export const TeethDiagram: React.FC<TeethDiagramProps> = ({ selectedTeeth, onSelectionChange, title = "Select Teeth", readOnly = false }) => {
    
    const handleToggle = (toothNumber: number) => {
        if (readOnly || !onSelectionChange) return;

        const newSelection = selectedTeeth.includes(toothNumber)
            ? selectedTeeth.filter(t => t !== toothNumber)
            : [...selectedTeeth, toothNumber];
        onSelectionChange(newSelection.sort((a,b) => a - b));
    };

    const renderJaw = (teeth: number[]) => (
        <div className="flex justify-center items-end space-x-1">
            {teeth.map(num => (
                <Tooth key={num} number={num} isSelected={selectedTeeth.includes(num)} onToggle={handleToggle} readOnly={readOnly} />
            ))}
        </div>
    );

    return (
        <div className="p-4 border rounded-lg bg-gray-50">
            <h4 className="text-lg font-semibold text-navy-700 mb-4 text-center">{title}</h4>
            <div className="space-y-4">
                {/* Upper Jaw */}
                <div className="flex justify-center space-x-8">
                    {renderJaw(upperJawRight.slice().reverse())}
                    {renderJaw(upperJawLeft)}
                </div>

                {/* Lower Jaw */}
                <div className="flex justify-center space-x-8">
                    {renderJaw(lowerJawLeft.slice().reverse())}
                    {renderJaw(lowerJawRight)}
                </div>
            </div>
            {selectedTeeth.length > 0 &&
                <div className="mt-4 text-center text-sm text-gray-600">
                    <span className="font-semibold">Selected:</span> {selectedTeeth.join(', ')}
                </div>
            }
        </div>
    );
};