import React from 'react';
import { CalendarIcon } from './icons/IconComponents';

interface DateInputProps {
    value: string;
    onChange: (value: string) => void;
    onBlur?: (e: React.FocusEvent<HTMLInputElement>) => void;
    name?: string;
    placeholder?: string;
    required?: boolean;
    className?: string;
    error?: boolean;
}

const formatInputToDate = (input: string): string => {
    const digitsOnly = input.replace(/\D/g, '');
    if (digitsOnly.length <= 2) {
        return digitsOnly;
    }
    if (digitsOnly.length <= 4) {
        return `${digitsOnly.slice(0, 2)}/${digitsOnly.slice(2)}`;
    }
    return `${digitsOnly.slice(0, 2)}/${digitsOnly.slice(2, 4)}/${digitsOnly.slice(4, 8)}`;
};

export const DateInput: React.FC<DateInputProps> = ({ 
    value, 
    onChange, 
    onBlur,
    name,
    placeholder = "DD/MM/YYYY", 
    required = false, 
    className = '', 
    error = false 
}) => {
    
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const formattedValue = formatInputToDate(e.target.value);
        onChange(formattedValue);
    };

    return (
        <div className={`relative ${className}`}>
            <input
                type="text"
                name={name}
                placeholder={placeholder}
                value={value}
                onChange={handleChange}
                onBlur={onBlur}
                required={required}
                maxLength={10}
                className={`w-full border rounded-md shadow-sm p-2 pl-10 ${error ? 'border-red-500' : 'border-gray-300'}`}
            />
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <CalendarIcon className="w-5 h-5 text-gray-400" />
            </div>
        </div>
    );
};
