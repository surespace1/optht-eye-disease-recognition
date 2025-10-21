import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  HomeIcon,
  UserIcon,
  Bars3Icon,
  XMarkIcon,
  ChevronDownIcon,
  DocumentTextIcon
} from '@heroicons/react/24/outline';
import { isAuthenticated, clearTokens } from '../utils/auth';

export default function Navbar({ authenticated }) {
  const [isOpen, setIsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  // 菜单切换动画
  const toggleMenu = () => {
    setIsOpen(prev => !prev);
  };

  // 个人资料切换动画
  const toggleProfile = () => {
    setProfileOpen(prev => !prev);
  };

  // 获取当前路径
  const currentPath = window.location.pathname;

  const handleLogout = () => {
    clearTokens();
    window.location.href = '/login';
  };

  return (
    <nav className="bg-primary-50 shadow-sm sticky top-0 z-50 border-b border-primary-100 font-sans">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex">
            {/* Desktop Menu */}
            <div className="hidden md:flex md:space-x-8 md:ml-10">
              <Link
                to="/"
                className={`inline-flex items-center px-1 pt-1 text-sm font-medium transition-colors ${
                  currentPath === '/'
                    ? 'text-primary-600 border-b-2 border-primary-600'
                    : 'text-gray-500 hover:text-primary-500'
                }`}
              >
                <HomeIcon className="h-5 w-5 mr-1" />
                首页
              </Link>
              {authenticated && (
                <>
                  <Link
                    to="/profile"
                    className={`inline-flex items-center px-1 pt-1 text-sm font-medium transition-colors ${
                      currentPath === '/profile'
                        ? 'text-primary-600 border-b-2 border-primary-600'
                        : 'text-gray-500 hover:text-primary-500'
                    }`}
                  >
                    <UserIcon className="h-5 w-5 mr-1" />
                    个人资料
                  </Link>
                  <Link
                    to="/reports"
                    className={`inline-flex items-center px-1 pt-1 text-sm font-medium transition-colors ${
                      currentPath === '/reports'
                        ? 'text-primary-600 border-b-2 border-primary-600'
                        : 'text-gray-500 hover:text-primary-500'
                    }`}
                  >
                    <DocumentTextIcon className="h-5 w-5 mr-1" />
                    历史报告
                  </Link>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center">
            {/* Mobile Menu Button */}
            <div className="-mr-2 flex md:hidden">
              <button
                onClick={toggleMenu}
                type="button"
                className="inline-flex items-center justify-center p-2 rounded-md text-gray-400 hover:text-gray-500 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-blue-500"
              >
                <span className="sr-only">打开主菜单</span>
                {isOpen ? (
                  <XMarkIcon className="block h-6 w-6" />
                ) : (
                  <Bars3Icon className="block h-6 w-6" />
                )}
              </button>
            </div>

            {/* Desktop Auth Links */}
            <div className="hidden md:flex md:items-center md:space-x-4">
              {authenticated ? (
                <div className="relative">
                  <button
                    onClick={toggleProfile}
                    className="flex items-center text-sm font-medium text-gray-700 hover:text-gray-900 dark:text-gray-300 dark:hover:text-gray-100 focus:outline-none"
                  >
                    <div className="h-8 w-8 rounded-full bg-gray-200 flex items-center justify-center">
                      <UserIcon className="h-5 w-5" />
                    </div>
                    <ChevronDownIcon className="ml-1 h-4 w-4" />
                  </button>

                  {profileOpen && (
                    <div className="origin-top-right absolute right-0 mt-2 w-48 rounded-lg shadow-lg bg-white dark:bg-gray-700 ring-1 ring-blue-100 dark:ring-gray-600">
                      <div className="py-1">
                        <Link
                          to="/profile"
                          className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-600"
                        >
                          个人资料
                        </Link>
                        <button
                          onClick={handleLogout}
                          className="w-full text-left block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-600"
                        >
                          退出登录
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <>
                  <Link
                    to="/login"
                    className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-lg text-white bg-primary-600 hover:bg-primary-700 shadow-md hover:shadow-lg transition-all"
                  >
                    登录
                  </Link>
                  <Link
                    to="/register"
                    className="inline-flex items-center px-4 py-2 border border-primary-200 text-sm font-medium rounded-lg text-primary-700 bg-white hover:bg-primary-50 shadow-sm hover:shadow-md transition-all"
                  >
                    注册
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      <div className={`md:hidden transition-all duration-300 ease-in-out ${
        isOpen ? 'max-h-screen opacity-100' : 'max-h-0 opacity-0 overflow-hidden'
      }`}>
          <div className="pt-2 pb-3 space-y-1">
            <Link
              to="/"
              className="block pl-3 pr-4 py-2 border-l-4 border-transparent text-base font-medium text-gray-600 hover:text-gray-800 hover:bg-gray-50 hover:border-gray-300"
            >
              首页
            </Link>
          </div>
          
          <div className="pt-4 pb-3 border-t border-gray-200">
            {authenticated ? (
              <div className="space-y-1">
                <Link
                  to="/profile"
                  className="block px-4 py-2 text-base font-medium text-gray-500 hover:text-gray-800 hover:bg-gray-100"
                >
                  个人资料
                </Link>
                <Link
                  to="/reports"
                  className="block px-4 py-2 text-base font-medium text-gray-500 hover:text-gray-800 hover:bg-gray-100"
                >
                  历史报告
                </Link>
                <button
                  onClick={handleLogout}
                  className="block w-full px-4 py-2 text-base font-medium text-gray-500 hover:text-gray-800 hover:bg-gray-100 text-left"
                >
                  退出登录
                </button>
              </div>
            ) : (
              <div className="space-y-1">
                <Link
                  to="/login"
                  className="block w-full px-4 py-2 text-base font-medium text-gray-500 hover:text-gray-800 hover:bg-gray-100"
                >
                  登录
                </Link>
                <Link
                  to="/register"
                  className="block w-full px-4 py-2 text-base font-medium text-gray-500 hover:text-gray-800 hover:bg-gray-100"
                >
                  注册
                </Link>
              </div>
            )}
          </div>
        </div>
    </nav>
  );
}
