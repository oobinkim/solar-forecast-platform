// 디자인 시스템 타입 선언
import React from "react";

// 버튼 타입
export interface ButtonProps {
  children: React.ReactNode;
  variant?: "primary" | "secondary" | "outline";
  size?: "sm" | "md" | "lg";
  disabled?: boolean;
  onClick?: () => void;
}

// 인풋 타입
export interface InputProps {
  value?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  error?: string;
}

// 카드 타입
export interface CardProps {
  children: React.ReactNode;
  padding?: "sm" | "md" | "lg";
  shadow?: boolean;
}

// 컴포넌트 선언
export const Button: React.FC<ButtonProps>;
export const Input: React.FC<InputProps>;
export const Card: React.FC<CardProps>;
export const Typography: React.FC<{
  children: React.ReactNode;
  variant?: "h1" | "h2" | "h3" | "body" | "caption";
  color?: string;
}>;

// 유틸리티
export const formatCurrency: (amount: number) => string;
export const formatDate: (date: Date) => string;
export const cn: (...classes: string[]) => string;
