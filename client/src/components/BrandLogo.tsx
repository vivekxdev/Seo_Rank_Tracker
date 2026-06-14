type BrandLogoProps = {
    showText?: boolean;
    className?: string;
    iconClassName?: string;
    textClassName?: string;
};

export default function BrandLogo({ showText = true, className = "", iconClassName = "", textClassName = "" }: BrandLogoProps) {
    return (
        <div className={`inline-flex items-center gap-2 ${className}`.trim()}>
            <img src="/rankpilot-logo.svg" alt="Rank Pilot" className={iconClassName} />
            {showText && <span className={`tracking-tight font-semibold ${textClassName}`.trim()}>Rank Pilot</span>}
        </div>
    );
}