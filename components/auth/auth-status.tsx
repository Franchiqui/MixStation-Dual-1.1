'use client';

import React from 'react';
import Link from 'next/link';
import { useSession, signOut } from 'next-auth/react';
import { usePathname } from 'next/navigation';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { authPaths } from '@/lib/auth-config';
import { LogOut, User, Settings, Home } from 'lucide-react';

export interface AuthStatusPaths {
  login: string;
  register: string;
  home: string;
  profile: string;
  settings: string;
}

export interface AuthStatusProps {
  /** Rutas personalizadas para los enlaces de autenticación */
  paths?: Partial<AuthStatusPaths>;
}

export default function AuthStatus({ paths }: AuthStatusProps) {
  const { data: session, status } = useSession();
  const pathname = usePathname();
  const isAuthRoute = pathname.startsWith('/auth');

  // Combinar rutas personalizadas con las predeterminadas
  const resolvedPaths: AuthStatusPaths = {
    login: paths?.login ?? authPaths.login,
    register: paths?.register ?? authPaths.register,
    home: paths?.home ?? authPaths.home,
    profile: paths?.profile ?? authPaths.profile,
    settings: paths?.settings ?? authPaths.settings,
  };

  // Si está cargando, mostrar skeleton
  if (status === 'loading') {
    return (
      <div className="flex items-center gap-4">
        <Skeleton className="h-9 w-20" />
        <Skeleton className="h-8 w-8 rounded-full" />
      </div>
    );
  }

  // Si no está autenticado, mostrar botones de login/register
  if (!session) {
    return (
      <div className="flex items-center gap-2">
        <Button
          variant="ghost"
          size="sm"
          asChild
          className={isAuthRoute ? 'text-white hover:text-gray-300' : ''}
        >
          <Link href={resolvedPaths.login}>Iniciar sesión</Link>
        </Button>
        <Button
          size="sm"
          asChild
          className={
            isAuthRoute
              ? 'bg-white text-gray-900 hover:bg-gray-200'
              : 'bg-gray-900 text-white hover:bg-gray-800 dark:bg-white dark:text-gray-900 dark:hover:bg-gray-200'
          }
        >
          <Link href={resolvedPaths.register}>Registrarse</Link>
        </Button>
      </div>
    );
  }

  // Si está autenticado, mostrar menú de usuario
  const user = session.user;
  const userInitials = user?.name
    ? user.name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2)
    : user?.email?.[0]?.toUpperCase() ?? 'U';

  return (
    <div className="flex items-center gap-4">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            className="relative h-8 w-8 rounded-full p-0"
          >
            <Avatar className="h-8 w-8">
              <AvatarImage
                src={user?.image ?? undefined}
                alt={user?.name ?? 'Usuario'}
              />
              <AvatarFallback>{userInitials}</AvatarFallback>
            </Avatar>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-56" align="end" forceMount>
          <DropdownMenuLabel className="font-normal">
            <div className="flex flex-col space-y-1">
              <p className="text-sm font-medium leading-none">
                {user?.name ?? 'Usuario'}
              </p>
              <p className="text-xs leading-none text-muted-foreground">
                {user?.email}
              </p>
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild>
            <Link href={resolvedPaths.home} className="cursor-pointer">
              <Home className="mr-2 h-4 w-4" />
              <span>Inicio</span>
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link href={resolvedPaths.profile} className="cursor-pointer">
              <User className="mr-2 h-4 w-4" />
              <span>Perfil</span>
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link href={resolvedPaths.settings} className="cursor-pointer">
              <Settings className="mr-2 h-4 w-4" />
              <span>Configuración</span>
            </Link>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="cursor-pointer text-red-600 focus:text-red-600 dark:text-red-400 dark:focus:text-red-400"
            onClick={() => signOut({ callbackUrl: resolvedPaths.home })}
          >
            <LogOut className="mr-2 h-4 w-4" />
            <span>Cerrar sesión</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
