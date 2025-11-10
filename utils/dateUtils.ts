export const formatDateToDDMMYYYY = (dateInput: string | Date | undefined | null): string => {
    if (!dateInput) {
        return 'N/A';
    }
    try {
        const date = new Date(dateInput);
        if (isNaN(date.getTime())) {
            return 'Invalid Date';
        }
        const day = String(date.getUTCDate()).padStart(2, '0');
        const month = String(date.getUTCMonth() + 1).padStart(2, '0');
        const year = date.getUTCFullYear();
        return `${day}/${month}/${year}`;
    } catch (error) {
        console.error("Error formatting date:", dateInput, error);
        return 'Invalid Date';
    }
};

export const formatDateTimeToDDMMYYYYHHMM = (dateInput: string | Date | undefined | null): string => {
    if (!dateInput) {
        return 'N/A';
    }
    try {
        const date = new Date(dateInput);
        if (isNaN(date.getTime())) {
            return 'Invalid Date';
        }
        const day = String(date.getDate()).padStart(2, '0');
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const year = date.getFullYear();
        const hours = String(date.getHours()).padStart(2, '0');
        const minutes = String(date.getMinutes()).padStart(2, '0');
        return `${day}/${month}/${year} ${hours}:${minutes}`;
    } catch (error) {
        console.error("Error formatting date-time:", dateInput, error);
        return 'Invalid Date';
    }
};

export const isValidDDMMYYYY = (dateString: string): boolean => {
    if (!/^\d{2}\/\d{2}\/\d{4}$/.test(dateString)) {
        return false; // Invalid format
    }

    const [day, month, year] = dateString.split('/').map(Number);

    // Basic sanity checks
    if (year < 1900 || year > new Date().getFullYear() + 1) return false;
    if (month < 1 || month > 12) return false;
    if (day < 1 || day > 31) return false;

    // Create a date object. The month is 0-indexed in JS.
    const date = new Date(Date.UTC(year, month - 1, day));

    // Check if the date object values match the input values.
    // This catches invalid dates like 31/02/2023.
    return (
        date.getUTCFullYear() === year &&
        date.getUTCMonth() === month - 1 &&
        date.getUTCDate() === day
    );
};

export const convertDDMMYYYYtoYYYYMMDD = (dateString: string): string => {
    if (!isValidDDMMYYYY(dateString)) {
        return '';
    }
    const [day, month, year] = dateString.split('/');
    return `${year}-${month}-${day}`;
};

export const convertYYYYMMDDtoDDMMYYYY = (dateString: string | null | undefined): string => {
    if (!dateString) return '';
    try {
        const [year, month, day] = dateString.split('T')[0].split('-');
        if (year && month && day) {
            return `${day}/${month}/${year}`;
        }
        return '';
    } catch {
        return '';
    }
};