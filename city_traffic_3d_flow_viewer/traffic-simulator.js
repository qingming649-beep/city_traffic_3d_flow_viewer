class TrafficSimulator {
    constructor() {
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.controls = null;
        this.clock = null;
        
        this.cars = [];
        this.roads = [];
        this.intersections = [];
        this.trafficFlowLines = [];
        this.flowParticles = [];
        
        this.currentTimePeriod = 'morning';
        this.playbackSpeed = 1;
        this.isFreeView = true;
        this.isUpdating = false;
        
        this.debugLogs = [];
        this.maxLogEntries = 50;
        
        this.timePeriodData = {
            morning: {
                name: '早高峰',
                carCount: 200,
                avgSpeed: 40,
                congestionIndex: 6,
                flowStatus: '轻度拥堵',
                roadCongestion: {
                    'main-e': 0.80,
                    'main-w': 0.75,
                    'sub-n': 0.55,
                    'sub-s': 0.45,
                    'outer-e': 0.65,
                    'outer-w': 0.55,
                    'outer-n': 0.45,
                    'outer-s': 0.35
                }
            },
            noon: {
                name: '午间',
                carCount: 120,
                avgSpeed: 60,
                congestionIndex: 3,
                flowStatus: '畅通',
                roadCongestion: {
                    'main-e': 0.35,
                    'main-w': 0.30,
                    'sub-n': 0.30,
                    'sub-s': 0.25,
                    'outer-e': 0.30,
                    'outer-w': 0.25,
                    'outer-n': 0.25,
                    'outer-s': 0.20
                }
            },
            evening: {
                name: '晚高峰',
                carCount: 250,
                avgSpeed: 25,
                congestionIndex: 8,
                flowStatus: '严重拥堵',
                roadCongestion: {
                    'main-e': 0.95,
                    'main-w': 0.90,
                    'sub-n': 0.85,
                    'sub-s': 0.80,
                    'outer-e': 0.88,
                    'outer-w': 0.82,
                    'outer-n': 0.75,
                    'outer-s': 0.70
                }
            },
            night: {
                name: '夜间',
                carCount: 50,
                avgSpeed: 70,
                congestionIndex: 1,
                flowStatus: '畅通',
                roadCongestion: {
                    'main-e': 0.15,
                    'main-w': 0.12,
                    'sub-n': 0.10,
                    'sub-s': 0.08,
                    'outer-e': 0.10,
                    'outer-w': 0.08,
                    'outer-n': 0.08,
                    'outer-s': 0.05
                }
            }
        };
        
        this.roadConfigs = [
            { id: 'main-e', name: '主干道东向', start: { x: -60, z: 0 }, end: { x: 60, z: 0 }, width: 12, lanes: 4, color: 0x334466, isMain: true },
            { id: 'main-w', name: '主干道西向', start: { x: 60, z: 0 }, end: { x: -60, z: 0 }, width: 12, lanes: 4, color: 0x334466, isMain: true },
            { id: 'sub-n', name: '次干道北向', start: { x: 0, z: -60 }, end: { x: 0, z: 60 }, width: 10, lanes: 3, color: 0x2a3a52, isMain: false },
            { id: 'sub-s', name: '次干道南向', start: { x: 0, z: 60 }, end: { x: 0, z: -60 }, width: 10, lanes: 3, color: 0x2a3a52, isMain: false },
            { id: 'outer-e', name: '外环东向', start: { x: -80, z: 30 }, end: { x: 80, z: 30 }, width: 10, lanes: 3, color: 0x2a3a52, isMain: false },
            { id: 'outer-w', name: '外环西向', start: { x: 80, z: 30 }, end: { x: -80, z: 30 }, width: 10, lanes: 3, color: 0x2a3a52, isMain: false },
            { id: 'outer-n', name: '外环北向', start: { x: -80, z: -30 }, end: { x: 80, z: -30 }, width: 10, lanes: 3, color: 0x2a3a52, isMain: false },
            { id: 'outer-s', name: '外环南向', start: { x: 80, z: -30 }, end: { x: -80, z: -30 }, width: 10, lanes: 3, color: 0x2a3a52, isMain: false }
        ];
        
        this.log('info', '🚀 TrafficSimulator 初始化开始...');
        this.init();
        this.createCity();
        this.setupEventListeners();
        this.log('success', '✅ TrafficSimulator 初始化完成');
        this.animate();
    }
    
    log(type, message) {
        const timestamp = new Date().toLocaleTimeString();
        const entry = { time: timestamp, type: type, message: message };
        
        console.log(`[${timestamp}] [${type.toUpperCase()}] ${message}`);
        
        this.debugLogs.unshift(entry);
        if (this.debugLogs.length > this.maxLogEntries) {
            this.debugLogs.pop();
        }
        
        this.updateDebugLogUI();
    }
    
    updateDebugLogUI() {
        const logContainer = document.getElementById('debug-log');
        if (!logContainer) return;
        
        logContainer.innerHTML = this.debugLogs.map(entry => `
            <div class="log-entry">
                <span class="log-time">${entry.time}</span>
                <span class="log-message log-${entry.type}">${entry.message}</span>
            </div>
        `).join('');
    }
    
    init() {
        this.log('info', '📐 初始化 Three.js 场景...');
        
        const container = document.getElementById('canvas-container');
        
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x0a0a1a);
        this.scene.fog = new THREE.Fog(0x0a0a1a, 50, 200);
        
        const aspect = window.innerWidth / window.innerHeight;
        this.camera = new THREE.PerspectiveCamera(60, aspect, 0.1, 1000);
        this.camera.position.set(80, 80, 80);
        this.camera.lookAt(0, 0, 0);
        
        this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(window.devicePixelRatio);
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        container.appendChild(this.renderer.domElement);
        
        this.controls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
        this.controls.enableDamping = true;
        this.controls.dampingFactor = 0.05;
        this.controls.minDistance = 20;
        this.controls.maxDistance = 200;
        this.controls.maxPolarAngle = Math.PI / 2.1;
        
        this.clock = new THREE.Clock();
        
        this.addLights();
        this.createGround();
        
        this.log('success', '✅ Three.js 场景初始化完成');
    }
    
    addLights() {
        this.log('info', '💡 添加光照系统...');
        
        const ambientLight = new THREE.AmbientLight(0x404060, 0.5);
        this.scene.add(ambientLight);
        
        const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
        directionalLight.position.set(50, 100, 50);
        directionalLight.castShadow = true;
        directionalLight.shadow.mapSize.width = 2048;
        directionalLight.shadow.mapSize.height = 2048;
        directionalLight.shadow.camera.near = 0.5;
        directionalLight.shadow.camera.far = 500;
        directionalLight.shadow.camera.left = -100;
        directionalLight.shadow.camera.right = 100;
        directionalLight.shadow.camera.top = 100;
        directionalLight.shadow.camera.bottom = -100;
        this.scene.add(directionalLight);
        
        const hemiLight = new THREE.HemisphereLight(0x87ceeb, 0x2a3a52, 0.3);
        this.scene.add(hemiLight);
        
        this.log('success', '✅ 光照系统添加完成');
    }
    
    createGround() {
        this.log('info', '🌍 创建地面...');
        
        const groundGeometry = new THREE.PlaneGeometry(300, 300);
        const groundMaterial = new THREE.MeshStandardMaterial({
            color: 0x1a2535,
            roughness: 0.9,
            metalness: 0.1
        });
        const ground = new THREE.Mesh(groundGeometry, groundMaterial);
        ground.rotation.x = -Math.PI / 2;
        ground.receiveShadow = true;
        this.scene.add(ground);
        
        const gridHelper = new THREE.GridHelper(300, 100, 0x2a4a6a, 0x1a3050);
        gridHelper.position.y = 0.01;
        this.scene.add(gridHelper);
        
        this.log('success', '✅ 地面创建完成');
    }
    
    createCity() {
        this.log('info', '🏙️ 创建城市模型...');
        
        this.createRoads();
        this.createIntersections();
        this.createBuildings();
        this.createTrafficFlowVisualization();
        
        this.log('info', '🚗 初始化车辆系统...');
        this.updateTrafficForTimePeriod(this.currentTimePeriod);
        
        this.log('success', '✅ 城市模型创建完成');
    }
    
    createRoads() {
        this.log('info', '🛣️ 创建道路系统...');
        
        this.roadConfigs.forEach(config => {
            const road = this.createRoad(config);
            this.roads.push({
                mesh: road,
                config: config,
                congestion: 0
            });
            this.scene.add(road);
            this.log('info', `   道路创建: ${config.name} (${config.id})`);
        });
        
        this.log('success', `✅ 道路系统创建完成，共 ${this.roads.length} 条道路`);
    }
    
    createRoad(config) {
        const group = new THREE.Group();
        
        const dx = config.end.x - config.start.x;
        const dz = config.end.z - config.start.z;
        const length = Math.sqrt(dx * dx + dz * dz);
        const angle = Math.atan2(dx, dz);
        
        const roadGeometry = new THREE.PlaneGeometry(config.width, length);
        const roadMaterial = new THREE.MeshStandardMaterial({
            color: config.color,
            roughness: 0.8,
            metalness: 0.2
        });
        const road = new THREE.Mesh(roadGeometry, roadMaterial);
        road.rotation.x = -Math.PI / 2;
        road.rotation.z = angle;
        
        const midX = (config.start.x + config.end.x) / 2;
        const midZ = (config.start.z + config.end.z) / 2;
        road.position.set(midX, 0.02, midZ);
        road.receiveShadow = true;
        group.add(road);
        
        const laneMarkings = this.createLaneMarkings(config, length, angle, midX, midZ);
        group.add(laneMarkings);
        
        return group;
    }
    
    createLaneMarkings(config, length, angle, midX, midZ) {
        const group = new THREE.Group();
        const lanes = config.lanes;
        const laneWidth = config.width / lanes;
        
        for (let i = 1; i < lanes; i++) {
            const offset = (i - lanes / 2) * laneWidth + laneWidth / 2;
            
            for (let j = 0; j < Math.floor(length / 4); j++) {
                const markingGeometry = new THREE.PlaneGeometry(0.15, 2);
                const markingMaterial = new THREE.MeshBasicMaterial({
                    color: config.isMain ? 0xffff00 : 0xffffff,
                    transparent: true,
                    opacity: 0.8
                });
                const marking = new THREE.Mesh(markingGeometry, markingMaterial);
                marking.rotation.x = -Math.PI / 2;
                marking.rotation.z = angle;
                
                if (Math.abs(angle) < 0.1) {
                    marking.position.set(
                        midX - length / 2 + j * 4 + 1,
                        0.03,
                        midZ + offset
                    );
                } else {
                    marking.position.set(
                        midX + offset,
                        0.03,
                        midZ - length / 2 + j * 4 + 1
                    );
                }
                
                group.add(marking);
            }
        }
        
        return group;
    }
    
    createIntersections() {
        this.log('info', '🚦 创建路口系统...');
        
        const intersectionPositions = [
            { x: 0, z: 0 },
            { x: 30, z: 30 },
            { x: -30, z: 30 },
            { x: 30, z: -30 },
            { x: -30, z: -30 }
        ];
        
        intersectionPositions.forEach(pos => {
            const intersection = this.createIntersection(pos.x, pos.z);
            this.intersections.push({
                mesh: intersection,
                position: pos,
                trafficLights: this.createTrafficLights(pos.x, pos.z)
            });
            this.scene.add(intersection);
        });
        
        this.log('success', `✅ 路口系统创建完成，共 ${this.intersections.length} 个路口`);
    }
    
    createIntersection(x, z) {
        const group = new THREE.Group();
        
        const geometry = new THREE.PlaneGeometry(20, 20);
        const material = new THREE.MeshStandardMaterial({
            color: 0x3a4a6a,
            roughness: 0.8,
            metalness: 0.2
        });
        const intersection = new THREE.Mesh(geometry, material);
        intersection.rotation.x = -Math.PI / 2;
        intersection.position.set(x, 0.02, z);
        intersection.receiveShadow = true;
        group.add(intersection);
        
        return group;
    }
    
    createTrafficLights(x, z) {
        const trafficLights = [];
        const positions = [
            { x: x - 8, z: z - 8, dir: 'n' },
            { x: x + 8, z: z - 8, dir: 'w' },
            { x: x + 8, z: z + 8, dir: 's' },
            { x: x - 8, z: z + 8, dir: 'e' }
        ];
        
        positions.forEach(pos => {
            const lightGroup = new THREE.Group();
            
            const poleGeometry = new THREE.CylinderGeometry(0.1, 0.1, 3);
            const poleMaterial = new THREE.MeshStandardMaterial({ color: 0x444444 });
            const pole = new THREE.Mesh(poleGeometry, poleMaterial);
            pole.position.y = 1.5;
            lightGroup.add(pole);
            
            const boxGeometry = new THREE.BoxGeometry(0.5, 1.2, 0.3);
            const boxMaterial = new THREE.MeshStandardMaterial({ color: 0x222222 });
            const box = new THREE.Mesh(boxGeometry, boxMaterial);
            box.position.y = 3.5;
            lightGroup.add(box);
            
            const lightGeometry = new THREE.SphereGeometry(0.12, 16, 16);
            
            const redMaterial = new THREE.MeshBasicMaterial({ 
                color: 0xff0000,
                transparent: true,
                opacity: 0.3
            });
            const redLight = new THREE.Mesh(lightGeometry, redMaterial);
            redLight.position.set(0, 4, 0);
            lightGroup.add(redLight);
            
            const yellowMaterial = new THREE.MeshBasicMaterial({ 
                color: 0xffff00,
                transparent: true,
                opacity: 0.3
            });
            const yellowLight = new THREE.Mesh(lightGeometry, yellowMaterial);
            yellowLight.position.set(0, 3.6, 0);
            lightGroup.add(yellowLight);
            
            const greenMaterial = new THREE.MeshBasicMaterial({ 
                color: 0x00ff00,
                transparent: true,
                opacity: 0.8
            });
            const greenLight = new THREE.Mesh(lightGeometry, greenMaterial);
            greenLight.position.set(0, 3.2, 0);
            lightGroup.add(greenLight);
            
            lightGroup.position.set(pos.x, 0, pos.z);
            lightGroup.userData = {
                direction: pos.dir,
                lights: { red: redLight, yellow: yellowLight, green: greenLight },
                state: 'green',
                timer: 0
            };
            
            this.scene.add(lightGroup);
            trafficLights.push(lightGroup);
        });
        
        return trafficLights;
    }
    
    createBuildings() {
        this.log('info', '🏢 创建建筑物...');
        
        const buildingPositions = [
            { x: -40, z: -35, w: 15, h: 25, d: 15 },
            { x: -40, z: 35, w: 12, h: 35, d: 12 },
            { x: 40, z: -35, w: 18, h: 20, d: 18 },
            { x: 40, z: 35, w: 14, h: 30, d: 14 },
            { x: -20, z: -45, w: 10, h: 15, d: 10 },
            { x: 20, z: -45, w: 10, h: 28, d: 10 },
            { x: -20, z: 45, w: 10, h: 18, d: 10 },
            { x: 20, z: 45, w: 10, h: 22, d: 10 },
            { x: -60, z: 0, w: 12, h: 40, d: 12 },
            { x: 60, z: 0, w: 12, h: 35, d: 12 },
            { x: 0, z: -55, w: 15, h: 25, d: 15 },
            { x: 0, z: 55, w: 15, h: 30, d: 15 }
        ];
        
        buildingPositions.forEach(b => {
            this.createBuilding(b.x, b.z, b.w, b.h, b.d);
        });
        
        this.log('success', `✅ 建筑物创建完成，共 ${buildingPositions.length} 栋`);
    }
    
    createBuilding(x, z, width, height, depth) {
        const group = new THREE.Group();
        
        const bodyGeometry = new THREE.BoxGeometry(width, height, depth);
        const bodyMaterial = new THREE.MeshStandardMaterial({
            color: new THREE.Color().setHSL(0.6 + Math.random() * 0.1, 0.3, 0.3 + Math.random() * 0.2),
            roughness: 0.7,
            metalness: 0.3
        });
        const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
        body.position.y = height / 2;
        body.castShadow = true;
        body.receiveShadow = true;
        group.add(body);
        
        const windowMaterial = new THREE.MeshStandardMaterial({
            color: 0x00aaff,
            emissive: 0x003355,
            emissiveIntensity: 0.5,
            roughness: 0.2,
            metalness: 0.8
        });
        
        const windowSize = 0.8;
        const windowSpacing = 2;
        
        for (let floor = 1; floor < Math.floor(height / windowSpacing); floor++) {
            for (let col = 0; col < Math.floor(width / windowSpacing) - 1; col++) {
                const windowGeometry = new THREE.PlaneGeometry(windowSize, windowSize);
                
                const frontWindow = new THREE.Mesh(windowGeometry, windowMaterial);
                frontWindow.position.set(
                    -width / 2 + (col + 1) * windowSpacing,
                    floor * windowSpacing,
                    depth / 2 + 0.01
                );
                group.add(frontWindow);
                
                const backWindow = new THREE.Mesh(windowGeometry, windowMaterial);
                backWindow.position.set(
                    -width / 2 + (col + 1) * windowSpacing,
                    floor * windowSpacing,
                    -depth / 2 - 0.01
                );
                backWindow.rotation.y = Math.PI;
                group.add(backWindow);
            }
        }
        
        group.position.set(x, 0, z);
        this.scene.add(group);
    }
    
    createTrafficFlowVisualization() {
        this.log('info', '🌊 创建交通流量可视化系统...');
        
        this.clearFlowVisualization();
        
        this.roadConfigs.forEach(config => {
            const particles = this.createFlowParticlesForRoad(config);
            this.flowParticles.push({
                roadId: config.id,
                config: config,
                particles: particles,
                baseHeight: 0.1,
                currentHeight: 0.1,
                targetHeight: 0.1,
                baseSpeed: 0.01,
                currentSpeed: 0.01
            });
        });
        
        this.log('success', `✅ 交通流量可视化系统创建完成`);
    }
    
    createFlowParticlesForRoad(config) {
        const particles = [];
        const dx = config.end.x - config.start.x;
        const dz = config.end.z - config.start.z;
        const length = Math.sqrt(dx * dx + dz * dz);
        const angle = Math.atan2(dx, dz);
        
        const lanes = config.lanes;
        const laneWidth = config.width / lanes;
        const particleCount = config.isMain ? 30 : 20;
        
        for (let lane = 0; lane < lanes; lane++) {
            const offset = (lane - lanes / 2) * laneWidth + laneWidth / 2;
            
            for (let i = 0; i < particleCount; i++) {
                const progress = Math.random();
                const x = config.start.x + dx * progress;
                const z = config.start.z + dz * progress;
                
                const particleGeometry = new THREE.SphereGeometry(0.2, 8, 8);
                const particleMaterial = new THREE.MeshBasicMaterial({
                    color: 0x00ff00,
                    transparent: true,
                    opacity: 0.8
                });
                const particle = new THREE.Mesh(particleGeometry, particleMaterial);
                
                if (Math.abs(angle) < 0.1) {
                    particle.position.set(x, 0.1, z + offset);
                } else {
                    particle.position.set(x + offset, 0.1, z);
                }
                
                particle.userData = {
                    progress: progress,
                    lane: lane,
                    laneOffset: offset,
                    baseY: 0.1,
                    targetY: 0.1,
                    speed: 0.005,
                    trail: this.createTrail()
                };
                
                this.scene.add(particle);
                this.scene.add(particle.userData.trail);
                particles.push(particle);
            }
        }
        
        return particles;
    }
    
    createTrail() {
        const trailGeometry = new THREE.BufferGeometry();
        const trailPositions = new Float32Array(30);
        trailGeometry.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3));
        
        const trailMaterial = new THREE.MeshBasicMaterial({
            color: 0x00ff00,
            transparent: true,
            opacity: 0.3,
            linewidth: 2
        });
        
        const trail = new THREE.Line(trailGeometry, trailMaterial);
        trail.userData.positions = [];
        return trail;
    }
    
    clearFlowVisualization() {
        this.flowParticles.forEach(roadParticles => {
            roadParticles.particles.forEach(particle => {
                if (particle.userData.trail) {
                    this.scene.remove(particle.userData.trail);
                }
                this.scene.remove(particle);
            });
        });
        this.flowParticles = [];
        
        this.trafficFlowLines.forEach(roadLines => {
            roadLines.lines.forEach(line => {
                this.scene.remove(line);
            });
        });
        this.trafficFlowLines = [];
    }
    
    updateTrafficForTimePeriod(timePeriod) {
        if (this.isUpdating) {
            this.log('warning', `⚠️ 正在更新中，忽略重复请求: ${timePeriod}`);
            return;
        }
        
        this.isUpdating = true;
        
        try {
            const data = this.timePeriodData[timePeriod];
            const oldTimePeriod = this.currentTimePeriod;
            const oldData = this.timePeriodData[oldTimePeriod];
            
            this.log('warning', `⏳ 时间段切换: ${oldData.name} -> ${data.name}`);
            this.log('info', `   预期车辆数: ${oldData.carCount} -> ${data.carCount}`);
            this.log('info', `   平均速度: ${oldData.avgSpeed} -> ${data.avgSpeed} km/h`);
            this.log('info', `   拥堵指数: ${oldData.congestionIndex} -> ${data.congestionIndex}`);
            
            this.currentTimePeriod = timePeriod;
            
            this.log('info', '🔄 开始同步车辆数据...');
            this.log('info', `   切换前 - 数组长度: ${this.cars.length}`);
            
            let actualSceneCarCount = 0;
            this.scene.traverse(obj => {
                if (obj.userData && obj.userData.isCar) {
                    actualSceneCarCount++;
                }
            });
            this.log('info', `   切换前 - 场景中实际标记车辆: ${actualSceneCarCount}`);
            
            this.log('info', '🧹 开始强制清理所有车辆...');
            
            const removedFromArray = this.cars.length;
            while (this.cars.length > 0) {
                const car = this.cars.pop();
                this.disposeCar(car);
            }
            this.log('success', `   从数组移除 ${removedFromArray} 辆车`);
            
            this.log('info', '🔍 强制清理场景中残留的车辆标记...');
            const objectsToRemove = [];
            this.scene.traverse(obj => {
                if (obj.userData && obj.userData.isCar) {
                    objectsToRemove.push(obj);
                }
            });
            
            if (objectsToRemove.length > 0) {
                this.log('warning', `   发现 ${objectsToRemove.length} 个残留车辆对象，强制移除...`);
                objectsToRemove.forEach(obj => {
                    this.scene.remove(obj);
                });
                this.log('success', `   已强制移除 ${objectsToRemove.length} 个残留对象`);
            } else {
                this.log('success', `   场景中无残留车辆对象`);
            }
            
            actualSceneCarCount = 0;
            this.scene.traverse(obj => {
                if (obj.userData && obj.userData.isCar) {
                    actualSceneCarCount++;
                }
            });
            this.log('info', `   清理后验证 - 场景中实际标记车辆: ${actualSceneCarCount}`);
            
            if (actualSceneCarCount !== 0 || this.cars.length !== 0) {
                this.log('error', `❌ 清理不完整! 数组: ${this.cars.length}, 场景: ${actualSceneCarCount}`);
            } else {
                this.log('success', '✅ 车辆清理验证通过!');
            }
            
            this.log('info', `   开始创建 ${data.carCount} 辆新车...`);
            
            for (let i = 0; i < data.carCount; i++) {
                this.createCar(data);
            }
            
            this.log('success', `   已创建 ${data.carCount} 辆车`);
            this.log('info', `   切换后 - 数组长度: ${this.cars.length}`);
            
            actualSceneCarCount = 0;
            this.scene.traverse(obj => {
                if (obj.userData && obj.userData.isCar) {
                    actualSceneCarCount++;
                }
            });
            this.log('info', `   切换后 - 场景中实际标记车辆: ${actualSceneCarCount}`);
            
            const verification = this.verifyCarCount(data.carCount);
            if (verification.match) {
                this.log('success', '✅ 车辆数量验证通过!');
            } else {
                this.log('error', `❌ 车辆数量验证失败! 预期: ${verification.expected}, 实际数组: ${verification.arrayCount}, 实际场景: ${verification.sceneCount}`);
                
                this.log('warning', '🔧 尝试自动修复...');
                while (this.cars.length > 0) {
                    const car = this.cars.pop();
                    this.disposeCar(car);
                }
                
                const forcedCleanup = [];
                this.scene.traverse(obj => {
                    if (obj.userData && obj.userData.isCar) {
                        forcedCleanup.push(obj);
                    }
                });
                forcedCleanup.forEach(obj => this.scene.remove(obj));
                
                this.log('info', `   重新创建 ${data.carCount} 辆车...`);
                for (let i = 0; i < data.carCount; i++) {
                    this.createCar(data);
                }
                
                const reVerification = this.verifyCarCount(data.carCount);
                if (reVerification.match) {
                    this.log('success', '✅ 自动修复成功!');
                } else {
                    this.log('error', '❌ 自动修复失败!');
                }
            }
            
            this.log('info', '🎨 更新道路拥堵可视化...');
            this.updateRoadCongestionVisuals(data.roadCongestion);
            
            this.log('info', '📊 更新统计数据...');
            this.updateStats(data);
            
            this.log('info', '🔧 更新调试面板...');
            this.updateDebugPanel();
            
            this.log('success', `✅ 时间段切换完成: ${data.name}`);
            
        } finally {
            this.isUpdating = false;
        }
    }
    
    verifyCarCount(expectedCount) {
        let sceneCarCount = 0;
        this.scene.traverse(obj => {
            if (obj.userData && obj.userData.isCar) {
                sceneCarCount++;
            }
        });
        
        return {
            expected: expectedCount,
            arrayCount: this.cars.length,
            sceneCount: sceneCarCount,
            match: this.cars.length === expectedCount && sceneCarCount === expectedCount
        };
    }
    
    disposeCar(car) {
        if (car && car.mesh) {
            car.mesh.traverse(child => {
                if (child.geometry) {
                    child.geometry.dispose();
                }
                if (child.material) {
                    if (Array.isArray(child.material)) {
                        child.material.forEach(m => m.dispose());
                    } else {
                        child.material.dispose();
                    }
                }
            });
            
            this.scene.remove(car.mesh);
        }
    }
    
    createCar(data) {
        const roadIndex = Math.floor(Math.random() * this.roads.length);
        const road = this.roads[roadIndex];
        const config = road.config;
        
        const carGroup = new THREE.Group();
        carGroup.userData.isCar = true;
        
        const bodyColors = [0xff3333, 0x3333ff, 0x33ff33, 0xffff33, 0xff33ff, 0x33ffff, 0xffffff, 0x333333];
        const bodyColor = bodyColors[Math.floor(Math.random() * bodyColors.length)];
        
        const bodyGeometry = new THREE.BoxGeometry(1.8, 0.8, 3.5);
        const bodyMaterial = new THREE.MeshStandardMaterial({
            color: bodyColor,
            roughness: 0.3,
            metalness: 0.7
        });
        const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
        body.position.y = 0.4;
        body.castShadow = true;
        body.receiveShadow = true;
        carGroup.add(body);
        
        const cabinGeometry = new THREE.BoxGeometry(1.5, 0.6, 2);
        const cabinMaterial = new THREE.MeshStandardMaterial({
            color: 0x1a2a4a,
            roughness: 0.1,
            metalness: 0.9,
            transparent: true,
            opacity: 0.7
        });
        const cabin = new THREE.Mesh(cabinGeometry, cabinMaterial);
        cabin.position.y = 1.1;
        cabin.position.z = -0.2;
        carGroup.add(cabin);
        
        const headlightGeometry = new THREE.SphereGeometry(0.15, 8, 8);
        const headlightMaterial = new THREE.MeshBasicMaterial({ color: 0xffffcc });
        
        const leftHeadlight = new THREE.Mesh(headlightGeometry, headlightMaterial);
        leftHeadlight.position.set(-0.6, 0.4, 1.75);
        carGroup.add(leftHeadlight);
        
        const rightHeadlight = new THREE.Mesh(headlightGeometry, headlightMaterial);
        rightHeadlight.position.set(0.6, 0.4, 1.75);
        carGroup.add(rightHeadlight);
        
        const taillightMaterial = new THREE.MeshBasicMaterial({ color: 0xff0000 });
        const leftTaillight = new THREE.Mesh(headlightGeometry, taillightMaterial);
        leftTaillight.position.set(-0.6, 0.4, -1.75);
        carGroup.add(leftTaillight);
        
        const rightTaillight = new THREE.Mesh(headlightGeometry, taillightMaterial);
        rightTaillight.position.set(0.6, 0.4, -1.75);
        carGroup.add(rightTaillight);
        
        const dx = config.end.x - config.start.x;
        const dz = config.end.z - config.start.z;
        const angle = Math.atan2(dx, dz);
        const length = Math.sqrt(dx * dx + dz * dz);
        
        const progress = Math.random();
        const x = config.start.x + dx * progress;
        const z = config.start.z + dz * progress;
        
        const lanes = config.lanes;
        const laneWidth = config.width / lanes;
        const lane = Math.floor(Math.random() * lanes);
        const laneOffset = (lane - lanes / 2) * laneWidth + laneWidth / 2;
        
        if (Math.abs(angle) < 0.1) {
            carGroup.position.set(x, 0.1, z + laneOffset);
        } else {
            carGroup.position.set(x + laneOffset, 0.1, z);
        }
        
        carGroup.rotation.y = -angle;
        
        const roadCongestion = data.roadCongestion[config.id] || 0.5;
        const baseSpeed = (1 - roadCongestion) * 0.15 + 0.02;
        
        const car = {
            mesh: carGroup,
            roadConfig: config,
            progress: progress,
            speed: baseSpeed * (0.7 + Math.random() * 0.6),
            lane: lane,
            laneOffset: laneOffset,
            angle: angle,
            length: length,
            waiting: false,
            waitTimer: 0
        };
        
        this.cars.push(car);
        this.scene.add(carGroup);
        
        return car;
    }
    
    updateRoadCongestionVisuals(roadCongestion) {
        this.flowParticles.forEach(roadParticles => {
            const congestion = roadCongestion[roadParticles.roadId] || 0.5;
            
            let color;
            let height;
            let speedFactor;
            
            if (congestion < 0.3) {
                color = new THREE.Color(0x00ff00);
                height = 0.5;
                speedFactor = 1.0;
            } else if (congestion < 0.5) {
                color = new THREE.Color(0xffff00);
                height = 1.5;
                speedFactor = 0.7;
            } else if (congestion < 0.7) {
                color = new THREE.Color(0xff9900);
                height = 2.5;
                speedFactor = 0.4;
            } else {
                color = new THREE.Color(0xff0000);
                height = 4.0;
                speedFactor = 0.15;
            }
            
            roadParticles.targetHeight = height;
            roadParticles.currentSpeed = roadParticles.baseSpeed * speedFactor;
            
            roadParticles.particles.forEach(particle => {
                particle.material.color = color;
                particle.userData.targetY = height;
                particle.userData.speed = 0.005 * speedFactor;
                
                if (particle.userData.trail) {
                    particle.userData.trail.material.color = color;
                }
            });
            
            roadParticles.config.congestion = congestion;
        });
        
        this.roads.forEach(road => {
            road.congestion = roadCongestion[road.config.id] || 0.5;
        });
        
        this.log('info', `   拥堵可视化已更新 - 颜色/高度/速度已应用`);
    }
    
    updateStats(data) {
        document.getElementById('car-count').textContent = data.carCount;
        document.getElementById('avg-speed').textContent = data.avgSpeed + ' km/h';
        document.getElementById('congestion-index').textContent = data.congestionIndex;
        document.getElementById('flow-status').textContent = data.flowStatus;
        
        const statusElement = document.getElementById('flow-status');
        if (data.flowStatus === '严重拥堵') {
            statusElement.style.color = '#ff0000';
        } else if (data.flowStatus === '轻度拥堵') {
            statusElement.style.color = '#ff9900';
        } else {
            statusElement.style.color = '#00ff00';
        }
    }
    
    updateDebugPanel() {
        const data = this.timePeriodData[this.currentTimePeriod];
        
        const timePeriodEl = document.getElementById('debug-time-period');
        if (timePeriodEl) {
            timePeriodEl.textContent = data.name;
        }
        
        const speedEl = document.getElementById('debug-speed');
        if (speedEl) {
            speedEl.textContent = this.playbackSpeed.toFixed(1) + 'x';
        }
        
        const viewModeEl = document.getElementById('debug-view-mode');
        if (viewModeEl) {
            viewModeEl.textContent = this.isFreeView ? '自由' : '固定';
        }
        
        const expectedCarsEl = document.getElementById('debug-expected-cars');
        if (expectedCarsEl) {
            expectedCarsEl.textContent = data.carCount;
        }
        
        const actualCarsEl = document.getElementById('debug-actual-cars');
        if (actualCarsEl) {
            let sceneCarCount = 0;
            this.scene.traverse(obj => {
                if (obj.userData && obj.userData.isCar) {
                    sceneCarCount++;
                }
            });
            actualCarsEl.textContent = sceneCarCount;
            
            if (sceneCarCount === data.carCount) {
                actualCarsEl.className = 'debug-value green';
            } else {
                actualCarsEl.className = 'debug-value red';
            }
        }
        
        const arrayLengthEl = document.getElementById('debug-array-length');
        if (arrayLengthEl) {
            arrayLengthEl.textContent = this.cars.length;
            
            if (this.cars.length === data.carCount) {
                arrayLengthEl.className = 'debug-value green';
            } else {
                arrayLengthEl.className = 'debug-value red';
            }
        }
        
        this.updateRoadListUI();
    }
    
    updateRoadListUI() {
        const roadListEl = document.getElementById('debug-road-list');
        if (!roadListEl) return;
        
        const data = this.timePeriodData[this.currentTimePeriod];
        
        let html = '';
        this.roadConfigs.forEach(config => {
            const congestion = data.roadCongestion[config.id] || 0;
            const congestionPercent = (congestion * 100).toFixed(0);
            
            let colorClass;
            let statusText;
            if (congestion < 0.3) {
                colorClass = 'green';
                statusText = '畅通';
            } else if (congestion < 0.5) {
                colorClass = 'yellow';
                statusText = '缓行';
            } else if (congestion < 0.7) {
                colorClass = 'orange';
                statusText = '拥堵';
            } else {
                colorClass = 'red';
                statusText = '严重';
            }
            
            html += `
                <div class="debug-item">
                    <span class="debug-label">${config.name}:</span>
                    <span class="debug-value ${colorClass}">${congestionPercent}% (${statusText})</span>
                </div>
            `;
        });
        
        roadListEl.innerHTML = html;
    }
    
    updateCars(deltaTime) {
        const data = this.timePeriodData[this.currentTimePeriod];
        
        this.cars.forEach(car => {
            if (car.waiting) {
                car.waitTimer -= deltaTime;
                if (car.waitTimer <= 0) {
                    car.waiting = false;
                }
                return;
            }
            
            const speed = car.speed * this.playbackSpeed * deltaTime * 60;
            car.progress += speed / car.length;
            
            const dx = car.roadConfig.end.x - car.roadConfig.start.x;
            const dz = car.roadConfig.end.z - car.roadConfig.start.z;
            
            const x = car.roadConfig.start.x + dx * car.progress;
            const z = car.roadConfig.start.z + dz * car.progress;
            
            if (Math.abs(car.angle) < 0.1) {
                car.mesh.position.set(x, 0.1, car.roadConfig.start.z + car.laneOffset);
            } else {
                car.mesh.position.set(car.roadConfig.start.x + car.laneOffset, 0.1, z);
            }
            
            if (car.progress > 0.45 && car.progress < 0.55) {
                if (Math.random() < 0.02 * data.congestionIndex) {
                    car.waiting = true;
                    car.waitTimer = 1 + Math.random() * 2;
                }
            }
            
            if (car.progress >= 1) {
                car.progress = 0;
                
                const newRoadIndex = Math.floor(Math.random() * this.roads.length);
                const newRoad = this.roads[newRoadIndex];
                car.roadConfig = newRoad.config;
                
                const newDx = newRoad.config.end.x - newRoad.config.start.x;
                const newDz = newRoad.config.end.z - newRoad.config.start.z;
                car.angle = Math.atan2(newDx, newDz);
                car.length = Math.sqrt(newDx * newDx + newDz * newDz);
                
                car.mesh.rotation.y = -car.angle;
                
                const roadCongestion = data.roadCongestion[newRoad.config.id] || 0.5;
                car.speed = ((1 - roadCongestion) * 0.15 + 0.02) * (0.7 + Math.random() * 0.6);
            }
        });
    }
    
    updateFlowParticles(deltaTime) {
        this.flowParticles.forEach(roadParticles => {
            const config = roadParticles.config;
            const dx = config.end.x - config.start.x;
            const dz = config.end.z - config.start.z;
            const angle = Math.atan2(dx, dz);
            const length = Math.sqrt(dx * dx + dz * dz);
            
            roadParticles.currentHeight += (roadParticles.targetHeight - roadParticles.currentHeight) * 0.02;
            
            roadParticles.particles.forEach(particle => {
                const speed = particle.userData.speed * this.playbackSpeed * deltaTime * 60;
                particle.userData.progress += speed;
                
                if (particle.userData.progress >= 1) {
                    particle.userData.progress = 0;
                }
                
                const x = config.start.x + dx * particle.userData.progress;
                const z = config.start.z + dz * particle.userData.progress;
                
                const waveOffset = Math.sin(Date.now() * 0.003 + particle.userData.progress * 10) * 0.3;
                particle.userData.targetY = roadParticles.currentHeight + waveOffset;
                particle.userData.baseY += (particle.userData.targetY - particle.userData.baseY) * 0.05;
                
                if (Math.abs(angle) < 0.1) {
                    particle.position.set(x, particle.userData.baseY, z + particle.userData.laneOffset);
                } else {
                    particle.position.set(x + particle.userData.laneOffset, particle.userData.baseY, z);
                }
                
                const opacityWave = 0.5 + Math.sin(Date.now() * 0.005 + particle.userData.progress * 20) * 0.3;
                particle.material.opacity = opacityWave;
                
                this.updateParticleTrail(particle);
            });
        });
    }
    
    updateParticleTrail(particle) {
        if (!particle.userData.trail) return;
        
        const trail = particle.userData.trail;
        const pos = particle.position;
        
        trail.userData.positions.unshift({ x: pos.x, y: pos.y, z: pos.z });
        
        if (trail.userData.positions.length > 10) {
            trail.userData.positions.pop();
        }
        
        if (trail.userData.positions.length >= 2) {
            const positions = trail.geometry.attributes.position.array;
            for (let i = 0; i < trail.userData.positions.length && i < 10; i++) {
                positions[i * 3] = trail.userData.positions[i].x;
                positions[i * 3 + 1] = trail.userData.positions[i].y;
                positions[i * 3 + 2] = trail.userData.positions[i].z;
            }
            trail.geometry.attributes.position.needsUpdate = true;
            trail.geometry.setDrawRange(0, trail.userData.positions.length);
        }
    }
    
    updateTrafficLights(deltaTime) {
        this.intersections.forEach(intersection => {
            intersection.trafficLights.forEach(lightGroup => {
                const userData = lightGroup.userData;
                userData.timer -= deltaTime * this.playbackSpeed;
                
                if (userData.timer <= 0) {
                    if (userData.state === 'green') {
                        userData.state = 'yellow';
                        userData.timer = 2;
                        userData.lights.green.material.opacity = 0.3;
                        userData.lights.yellow.material.opacity = 0.8;
                    } else if (userData.state === 'yellow') {
                        userData.state = 'red';
                        userData.timer = 8;
                        userData.lights.yellow.material.opacity = 0.3;
                        userData.lights.red.material.opacity = 0.8;
                    } else {
                        userData.state = 'green';
                        userData.timer = 10;
                        userData.lights.red.material.opacity = 0.3;
                        userData.lights.green.material.opacity = 0.8;
                    }
                }
            });
        });
    }
    
    setCameraView(view) {
        this.isFreeView = (view === 'free');
        
        const viewNames = {
            top: '俯视图',
            front: '正视图',
            side: '侧视图',
            free: '自由视角'
        };
        
        this.log('info', `📷 切换视角: ${viewNames[view]}`);
        
        const positions = {
            top: { x: 0, y: 100, z: 0.1 },
            front: { x: 0, y: 50, z: 100 },
            side: { x: 100, y: 50, z: 0 },
            free: null
        };
        
        if (positions[view]) {
            const pos = positions[view];
            this.camera.position.set(pos.x, pos.y, pos.z);
            this.camera.lookAt(0, 0, 0);
            this.controls.target.set(0, 0, 0);
            this.controls.update();
        }
        
        this.updateDebugPanel();
    }
    
    setupEventListeners() {
        this.log('info', '🎮 设置事件监听器...');
        
        window.addEventListener('resize', () => {
            this.camera.aspect = window.innerWidth / window.innerHeight;
            this.camera.updateProjectionMatrix();
            this.renderer.setSize(window.innerWidth, window.innerHeight);
        });
        
        document.querySelectorAll('.time-btn[data-time]').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.time-btn[data-time]').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.updateTrafficForTimePeriod(btn.dataset.time);
            });
        });
        
        document.querySelectorAll('.time-btn[data-speed]').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.time-btn[data-speed]').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                const oldSpeed = this.playbackSpeed;
                this.playbackSpeed = parseFloat(btn.dataset.speed);
                this.log('info', `⏱️ 播放速度: ${oldSpeed}x -> ${this.playbackSpeed}x`);
                this.updateDebugPanel();
            });
        });
        
        document.querySelectorAll('.camera-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                this.setCameraView(btn.dataset.view);
            });
        });
        
        this.log('success', '✅ 事件监听器设置完成');
    }
    
    animate() {
        requestAnimationFrame(() => this.animate());
        
        const deltaTime = this.clock.getDelta();
        
        this.updateCars(deltaTime);
        this.updateTrafficLights(deltaTime);
        this.updateFlowParticles(deltaTime);
        
        if (Math.random() < 0.01) {
            this.updateDebugPanel();
        }
        
        if (this.isFreeView) {
            this.controls.update();
        }
        
        this.renderer.render(this.scene, this.camera);
    }
}

window.addEventListener('DOMContentLoaded', () => {
    console.log('🌆 城市交通流量 3D 可视化系统启动...');
    console.log('============================================');
    
    const simulator = new TrafficSimulator();
    
    window.simulator = simulator;
    
    console.log('============================================');
    console.log('💡 可用调试命令:');
    console.log('   simulator.verifyCarCount(expectedCount) - 验证车辆数量');
    console.log('   simulator.log(type, message) - 添加日志');
    console.log('   simulator.cars.length - 查看车辆数组长度');
    console.log('============================================');
    
    function getSceneCarCount() {
        let count = 0;
        if (simulator && simulator.scene) {
            simulator.scene.traverse(obj => {
                if (obj.userData && obj.userData.isCar) {
                    count++;
                }
            });
        }
        return count;
    }
    
    function printState(prefix, label) {
        const period = simulator.currentTimePeriod;
        const data = simulator.timePeriodData[period];
        const expectedCars = data.carCount;
        const arrayLength = simulator.cars.length;
        const sceneCars = getSceneCarCount();
        const congestion = data.congestionIndex;
        
        const match = (arrayLength === expectedCars) && (sceneCars === expectedCars);
        
        console.log('');
        console.log('========== ' + label + ' ==========');
        console.log('时间段: ' + data.name + ' (' + period + ')');
        console.log('预期车辆数: ' + expectedCars);
        console.log('实际数组长度 (cars.length): ' + arrayLength);
        console.log('实际场景车辆 (scene.isCar): ' + sceneCars);
        console.log('拥堵指数: ' + congestion);
        console.log('验证结果: ' + (match ? '✅ 通过' : '❌ 失败'));
        
        return {
            expected: expectedCars,
            array: arrayLength,
            scene: sceneCars,
            congestion: congestion,
            match: match,
            period: data.name
        };
    }
    
    function runVerification() {
        console.log('');
        console.log('');
        console.log('============================================');
        console.log('🔍 开始自动验证 (实际结果)');
        console.log('============================================');
        
        const results = [];
        
        console.log('');
        console.log('--- 初始状态 (默认早高峰) ---');
        results.push(printState('', '初始状态'));
        
        console.log('');
        console.log('>>> 切换到: 午间 (NOON)');
        simulator.updateTrafficForTimePeriod('noon');
        results.push(printState('', '午间 (NOON)'));
        
        console.log('');
        console.log('>>> 切换到: 晚高峰 (EVENING)');
        simulator.updateTrafficForTimePeriod('evening');
        results.push(printState('', '晚高峰 (EVENING)'));
        
        console.log('');
        console.log('>>> 切换到: 夜间 (NIGHT)');
        simulator.updateTrafficForTimePeriod('night');
        results.push(printState('', '夜间 (NIGHT)'));
        
        console.log('');
        console.log('');
        console.log('============================================');
        console.log('🔄 测试: 连续快速切换');
        console.log('============================================');
        console.log('快速连续调用 3 次:');
        console.log('  1. updateTrafficForTimePeriod("evening")');
        console.log('  2. updateTrafficForTimePeriod("noon")');
        console.log('  3. updateTrafficForTimePeriod("night")');
        
        simulator.updateTrafficForTimePeriod('evening');
        simulator.updateTrafficForTimePeriod('noon');
        simulator.updateTrafficForTimePeriod('night');
        
        console.log('');
        console.log('等待完成后检查残留...');
        
        setTimeout(() => {
            const period = simulator.currentTimePeriod;
            const data = simulator.timePeriodData[period];
            const expected = data.carCount;
            const sceneCount = getSceneCarCount();
            const arrayCount = simulator.cars.length;
            
            console.log('');
            console.log('--- 快速切换后的实际状态 ---');
            console.log('当前时间段: ' + data.name);
            console.log('预期车辆数: ' + expected);
            console.log('场景中车辆数: ' + sceneCount);
            console.log('数组中车辆数: ' + arrayCount);
            
            const noResidue = (sceneCount === expected) && (arrayCount === expected);
            console.log('残留检查: ' + (noResidue ? '✅ 无残留' : '❌ 存在残留'));
            
            console.log('');
            console.log('============================================');
            console.log('📋 实际验证结果汇总');
            console.log('============================================');
            console.log('');
            results.forEach(r => {
                console.log(r.period + ':');
                console.log('  预期: ' + r.expected + ', 数组: ' + r.array + ', 场景: ' + r.scene + ', 拥堵: ' + r.congestion);
                console.log('  结果: ' + (r.match ? '✅' : '❌'));
            });
            console.log('');
            console.log('快速切换残留检查: ' + (noResidue ? '✅ 无残留' : '❌ 有残留'));
            console.log('');
            console.log('============================================');
            console.log('✅ 实际验证完成');
            console.log('============================================');
            
            window.verificationComplete = true;
            window.finalResults = {
                allPassed: results.every(r => r.match),
                noResidue: noResidue,
                detailed: results
            };
            
        }, 500);
    }
    
    setTimeout(() => {
        console.log('');
        console.log('⏳ 等待 2 秒后开始自动验证...');
        setTimeout(runVerification, 2000);
    }, 500);
});
