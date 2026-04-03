import React from 'react'
import { LucideIcon } from 'lucide-react'

interface CardProps {
  children: React.ReactNode
  className?: string
}

interface CardHeaderProps {
  children: React.ReactNode
  className?: string
}

interface CardTitleProps {
  icon?: LucideIcon
  children: React.ReactNode
  className?: string
}

interface CardContentProps {
  children: React.ReactNode
  className?: string
}

export function Card({ children, className = '' }: CardProps) {
  return (
    <div className={`bg-slate-800/50 rounded-lg border border-slate-700 ${className}`}>
      {children}
    </div>
  )
}

export function CardHeader({ children, className = '' }: CardHeaderProps) {
  return (
    <div className={`p-4 ${className}`}>
      {children}
    </div>
  )
}

export function CardTitle({ icon: Icon, children, className = '' }: CardTitleProps) {
  return (
    <h2 className={`font-semibold flex items-center space-x-2 text-slate-200 ${className}`}>
      {Icon && <Icon className="h-4 w-4" />}
      <span>{children}</span>
    </h2>
  )
}

export function CardContent({ children, className = '' }: CardContentProps) {
  return (
    <div className={`p-4 pt-0 space-y-4 ${className}`}>
      {children}
    </div>
  )
}