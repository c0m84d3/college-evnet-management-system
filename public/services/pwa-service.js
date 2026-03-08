// PWA Service for Progressive Web App Features
// Handles PWA installation, offline support, and mobile optimizations

class PWAService {
    constructor() {
        this.deferredPrompt = null;
        this.isInstalled = false;
        this.isOnline = navigator.onLine;
        this.swRegistration = null;
        this.initializeService();
    }

    initializeService() {
        // Listen for PWA installation prompt
        window.addEventListener('beforeinstallprompt', (e) => {
            e.preventDefault();
            this.deferredPrompt = e;
            this.showInstallButton();
        });

        // Listen for PWA installation
        window.addEventListener('appinstalled', () => {
            this.isInstalled = true;
            this.hideInstallButton();
            this.showInstallSuccess();
        });

        // Listen for online/offline status
        window.addEventListener('online', () => {
            this.isOnline = true;
            this.updateOnlineStatus(true);
        });

        window.addEventListener('offline', () => {
            this.isOnline = false;
            this.updateOnlineStatus(false);
        });

        // Register service worker
        this.registerServiceWorker();

        // Initialize mobile optimizations
        this.initializeMobileOptimizations();

        console.log('PWA Service initialized');
    }

    async registerServiceWorker() {
        try {
            if ('serviceWorker' in navigator) {
                const registration = await navigator.serviceWorker.register('/sw.js');
                this.swRegistration = registration;
                
                console.log('Service Worker registered:', registration);

                // Check for updates
                registration.addEventListener('updatefound', () => {
                    const newWorker = registration.installing;
                    
                    newWorker.addEventListener('statechange', () => {
                        if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                            this.showUpdateAvailable();
                        }
                    });
                });

                // Listen for controlling service worker
                navigator.serviceWorker.addEventListener('controllerchange', () => {
                    console.log('Service Worker controller changed');
                    this.showUpdateReady();
                });

            } else {
                console.log('Service Worker not supported');
            }
        } catch (error) {
            console.error('Service Worker registration failed:', error);
        }
    }

    async installPWA() {
        if (!this.deferredPrompt) {
            console.log('PWA installation prompt not available');
            return false;
        }

        try {
            this.deferredPrompt.prompt();
            const { outcome } = await this.deferredPrompt.userChoice;
            
            if (outcome === 'accepted') {
                console.log('PWA installation accepted');
                this.deferredPrompt = null;
                return true;
            } else {
                console.log('PWA installation dismissed');
                return false;
            }
        } catch (error) {
            console.error('PWA installation error:', error);
            return false;
        }
    }

    showInstallButton() {
        const installButton = document.getElementById('pwa-install-button');
        if (installButton) {
            installButton.style.display = 'block';
        } else {
            this.createInstallButton();
        }
    }

    hideInstallButton() {
        const installButton = document.getElementById('pwa-install-button');
        if (installButton) {
            installButton.style.display = 'none';
        }
    }

    createInstallButton() {
        const button = document.createElement('button');
        button.id = 'pwa-install-button';
        button.className = 'btn btn-primary pwa-install-btn';
        button.innerHTML = '<i class="fas fa-download me-2"></i>Install App';
        button.style.cssText = `
            position: fixed;
            bottom: 20px;
            right: 20px;
            z-index: 1000;
            border-radius: 50px;
            padding: 12px 20px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            animation: slideInUp 0.3s ease-out;
        `;

        button.addEventListener('click', () => {
            this.installPWA();
        });

        document.body.appendChild(button);
    }

    showInstallSuccess() {
        this.showToast('App installed successfully!', 'success');
    }

    showUpdateAvailable() {
        this.showToast('App update available!', 'info');
        this.createUpdateButton();
    }

    showUpdateReady() {
        this.showToast('App updated! Please refresh.', 'success');
        this.createRefreshButton();
    }

    createUpdateButton() {
        const button = document.createElement('button');
        button.id = 'pwa-update-button';
        button.className = 'btn btn-warning pwa-update-btn';
        button.innerHTML = '<i class="fas fa-sync me-2"></i>Update';
        button.style.cssText = `
            position: fixed;
            bottom: 80px;
            right: 20px;
            z-index: 1000;
            border-radius: 50px;
            padding: 12px 20px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            animation: slideInUp 0.3s ease-out;
        `;

        button.addEventListener('click', () => {
            this.updateApp();
        });

        document.body.appendChild(button);
    }

    createRefreshButton() {
        const button = document.createElement('button');
        button.id = 'pwa-refresh-button';
        button.className = 'btn btn-success pwa-refresh-btn';
        button.innerHTML = '<i class="fas fa-redo me-2"></i>Refresh';
        button.style.cssText = `
            position: fixed;
            bottom: 140px;
            right: 20px;
            z-index: 1000;
            border-radius: 50px;
            padding: 12px 20px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            animation: slideInUp 0.3s ease-out;
        `;

        button.addEventListener('click', () => {
            window.location.reload();
        });

        document.body.appendChild(button);
    }

    async updateApp() {
        if (this.swRegistration) {
            this.swRegistration.waiting.postMessage({ type: 'SKIP_WAITING' });
        }
    }

    updateOnlineStatus(isOnline) {
        const statusElement = document.getElementById('online-status');
        if (statusElement) {
            statusElement.className = `online-status ${isOnline ? 'online' : 'offline'}`;
            statusElement.textContent = isOnline ? 'Online' : 'Offline';
        }

        if (!isOnline) {
            this.showToast('You are offline. Some features may be limited.', 'warning');
        } else {
            this.showToast('You are back online!', 'success');
        }
    }

    initializeMobileOptimizations() {
        // Add touch gestures
        this.addTouchGestures();
        
        // Optimize viewport
        this.optimizeViewport();
        
        // Add mobile-specific CSS classes
        this.addMobileClasses();
        
        // Handle screen orientation
        this.handleOrientationChange();
        
        // Optimize images for mobile
        this.optimizeImages();
    }

    addTouchGestures() {
        let touchStartX = 0;
        let touchStartY = 0;
        let touchEndX = 0;
        let touchEndY = 0;

        document.addEventListener('touchstart', (e) => {
            touchStartX = e.changedTouches[0].screenX;
            touchStartY = e.changedTouches[0].screenY;
        }, false);

        document.addEventListener('touchend', (e) => {
            touchEndX = e.changedTouches[0].screenX;
            touchEndY = e.changedTouches[0].screenY;
            this.handleSwipeGesture(touchStartX, touchStartY, touchEndX, touchEndY);
        }, false);
    }

    handleSwipeGesture(startX, startY, endX, endY) {
        const deltaX = endX - startX;
        const deltaY = endY - startY;
        const minSwipeDistance = 50;

        if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > minSwipeDistance) {
            if (deltaX > 0) {
                this.onSwipeRight();
            } else {
                this.onSwipeLeft();
            }
        } else if (Math.abs(deltaY) > minSwipeDistance) {
            if (deltaY > 0) {
                this.onSwipeDown();
            } else {
                this.onSwipeUp();
            }
        }
    }

    onSwipeRight() {
        // Handle swipe right (e.g., go back)
        if (window.history.length > 1) {
            window.history.back();
        }
    }

    onSwipeLeft() {
        // Handle swipe left (e.g., go forward)
        window.history.forward();
    }

    onSwipeUp() {
        // Handle swipe up (e.g., show more content)
        console.log('Swipe up detected');
    }

    onSwipeDown() {
        // Handle swipe down (e.g., refresh)
        location.reload();
    }

    optimizeViewport() {
        const viewport = document.querySelector('meta[name="viewport"]');
        if (viewport) {
            viewport.setAttribute('content', 
                'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover'
            );
        }
    }

    addMobileClasses() {
        const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
        
        if (isMobile) {
            document.body.classList.add('mobile-device');
        }

        // Add device-specific classes
        if (/iPhone/i.test(navigator.userAgent)) {
            document.body.classList.add('iphone');
        } else if (/iPad/i.test(navigator.userAgent)) {
            document.body.classList.add('ipad');
        } else if (/Android/i.test(navigator.userAgent)) {
            document.body.classList.add('android');
        }
    }

    handleOrientationChange() {
        window.addEventListener('orientationchange', () => {
            setTimeout(() => {
                window.scrollTo(0, 0);
            }, 100);
        });

        window.addEventListener('resize', () => {
            this.adjustLayoutForScreen();
        });
    }

    adjustLayoutForScreen() {
        const width = window.innerWidth;
        const height = window.innerHeight;
        
        // Adjust font sizes based on screen size
        if (width < 768) {
            document.body.style.fontSize = '14px';
        } else if (width < 1024) {
            document.body.style.fontSize = '15px';
        } else {
            document.body.style.fontSize = '16px';
        }

        // Adjust navigation for mobile
        const navbar = document.querySelector('.navbar');
        if (navbar && width < 768) {
            navbar.classList.add('mobile-nav');
        }
    }

    optimizeImages() {
        const images = document.querySelectorAll('img');
        images.forEach(img => {
            // Add loading="lazy" for better performance
            if (!img.hasAttribute('loading')) {
                img.setAttribute('loading', 'lazy');
            }

            // Add responsive image handling
            img.addEventListener('error', () => {
                img.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgdmlld0JveD0iMCAwIDIwMCAyMDAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHdpZHRoPSIyMDAiIGhlaWdodD0iMjAwIiBmaWxsPSIjZjBmMGYwIi8+Cjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBkb21pbmFudC1iYXNlbGluZT0ibWlkZGxlIiBmaWxsPSIjOTk5IiBmb250LXNpemU9IjE0Ij5JbWFnZSBub3QgYXZhaWxhYmxlPC90ZXh0Pgo8L3N2Zz4=';
            });
        });
    }

    // Notification permissions
    async requestNotificationPermission() {
        if ('Notification' in window) {
            const permission = await Notification.requestPermission();
            return permission;
        }
        return 'denied';
    }

    // Show local notification
    showLocalNotification(title, options = {}) {
        if ('Notification' in window && Notification.permission === 'granted') {
            const notification = new Notification(title, {
                icon: '/icons/icon-192x192.png',
                badge: '/icons/badge-72x72.png',
                ...options
            });

            notification.onclick = () => {
                window.focus();
                notification.close();
            };

            return notification;
        }
        return null;
    }

    // Share API
    async shareContent(data) {
        if (navigator.share) {
            try {
                await navigator.share(data);
                return true;
            } catch (error) {
                console.error('Share error:', error);
                return false;
            }
        } else {
            // Fallback for browsers that don't support Web Share API
            this.fallbackShare(data);
            return false;
        }
    }

    fallbackShare(data) {
        const shareText = `${data.title}\n${data.text}\n${data.url}`;
        
        if (navigator.clipboard) {
            navigator.clipboard.writeText(shareText);
            this.showToast('Link copied to clipboard!', 'success');
        } else {
            // Fallback to textarea method
            const textarea = document.createElement('textarea');
            textarea.value = shareText;
            document.body.appendChild(textarea);
            textarea.select();
            document.execCommand('copy');
            document.body.removeChild(textarea);
            this.showToast('Link copied to clipboard!', 'success');
        }
    }

    // Camera access
    async requestCameraAccess() {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: 'environment' }
            });
            return stream;
        } catch (error) {
            console.error('Camera access error:', error);
            throw error;
        }
    }

    // Geolocation
    async getCurrentPosition() {
        return new Promise((resolve, reject) => {
            if (!navigator.geolocation) {
                reject(new Error('Geolocation not supported'));
                return;
            }

            navigator.geolocation.getCurrentPosition(
                (position) => resolve(position),
                (error) => reject(error),
                {
                    enableHighAccuracy: true,
                    timeout: 10000,
                    maximumAge: 300000
                }
            );
        });
    }

    // Vibration API
    vibrate(pattern) {
        if ('vibrate' in navigator) {
            navigator.vibrate(pattern);
        }
    }

    // Battery API
    async getBatteryInfo() {
        if ('getBattery' in navigator) {
            const battery = await navigator.getBattery();
            return {
                level: battery.level,
                charging: battery.charging,
                chargingTime: battery.chargingTime,
                dischargingTime: battery.dischargingTime
            };
        }
        return null;
    }

    // Screen Wake Lock
    async requestWakeLock() {
        if ('wakeLock' in navigator) {
            try {
                const wakeLock = await navigator.wakeLock.request('screen');
                return wakeLock;
            } catch (error) {
                console.error('Wake Lock error:', error);
                throw error;
            }
        }
        return null;
    }

    // Storage quota
    async getStorageQuota() {
        if ('storage' in navigator && 'estimate' in navigator.storage) {
            const estimate = await navigator.storage.estimate();
            return {
                quota: estimate.quota,
                usage: estimate.usage,
                usageDetails: estimate.usageDetails
            };
        }
        return null;
    }

    // Show toast notification
    showToast(message, type = 'info') {
        const toast = document.createElement('div');
        toast.className = `pwa-toast pwa-toast-${type}`;
        toast.textContent = message;
        toast.style.cssText = `
            position: fixed;
            top: 20px;
            left: 50%;
            transform: translateX(-50%);
            background: ${this.getToastColor(type)};
            color: white;
            padding: 12px 24px;
            border-radius: 8px;
            z-index: 10000;
            animation: slideInDown 0.3s ease-out;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        `;

        document.body.appendChild(toast);

        setTimeout(() => {
            toast.style.animation = 'slideOutUp 0.3s ease-out';
            setTimeout(() => {
                document.body.removeChild(toast);
            }, 300);
        }, 3000);
    }

    getToastColor(type) {
        const colors = {
            success: '#28a745',
            error: '#dc3545',
            warning: '#ffc107',
            info: '#17a2b8'
        };
        return colors[type] || colors.info;
    }

    // Check if running as PWA
    isPWAInstalled() {
        return window.matchMedia('(display-mode: standalone)').matches ||
               window.navigator.standalone ||
               document.referrer.includes('android-app://');
    }

    // Get device info
    getDeviceInfo() {
        return {
            userAgent: navigator.userAgent,
            platform: navigator.platform,
            language: navigator.language,
            cookieEnabled: navigator.cookieEnabled,
            onLine: navigator.onLine,
            isMobile: /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent),
            isPWA: this.isPWAInstalled(),
            screen: {
                width: screen.width,
                height: screen.height,
                colorDepth: screen.colorDepth,
                pixelDepth: screen.pixelDepth
            },
            viewport: {
                width: window.innerWidth,
                height: window.innerHeight
            }
        };
    }
}

// Create global instance
window.pwaService = new PWAService();

console.log('PWA Service loaded');
