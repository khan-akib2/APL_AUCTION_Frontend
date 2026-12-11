import Image from 'next/image';

export default function Logo({ size = 'md', className = '' }) {
  const sizes = {
    sm: 'w-20 h-9',
    md: 'w-28 h-12',
    lg: 'w-40 h-16',
    xl: 'w-52 h-20',
    '2xl': 'w-64 h-24',
  };
  return (
    <Image
      src="/RPL.png"
      alt="RPL - Rifah Chamber Of Commerce And Industry"
      width={320}
      height={115}
      priority
      loading="eager"
      className={`${sizes[size]} object-contain ${className}`}
    />
  );
}
