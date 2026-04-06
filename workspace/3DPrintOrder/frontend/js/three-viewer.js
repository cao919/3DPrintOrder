// Import Three.js and related modules
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

/**
 * Three.js 3D Viewer for 3D Print Order System
 */
class ThreeViewer {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        this.canvas = document.getElementById('threeCanvas');
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.controls = null;
        this.model = null;
        this.wireframeMode = false;
        this.defaultColor = 0x4a90d9;
        this.isInitialized = false;
        this.gridHelper = null;
        this.boundsBox = null;
        
        this.init();
    }

    init() {
        if (this.isInitialized) return;
        
        const width = this.container.clientWidth;
        const height = this.container.clientHeight;

        // Scene
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x0a0a1a);

        // Camera
        this.camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
        this.camera.position.set(5, 5, 8);
        this.camera.lookAt(0, 0, 0);

        // Renderer
        this.renderer = new THREE.WebGLRenderer({
            canvas: this.canvas,
            antialias: true,
            alpha: true
        });
        this.renderer.setSize(width, height);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

        // Controls
        try {
            this.controls = new OrbitControls(this.camera, this.canvas);
            this.controls.enableDamping = true;
            this.controls.dampingFactor = 0.08;
            this.controls.enablePan = true;
            this.controls.minDistance = 1;
            this.controls.maxDistance = 100;
            console.log('OrbitControls initialized successfully');
        } catch (error) {
            console.warn('OrbitControls not available, using basic controls:', error);
            // Fallback: create a simple controls object
            this.controls = {
                update: function() {},
                target: new THREE.Vector3(0, 0, 0)
            };
        }

        // Lights
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
        this.scene.add(ambientLight);

        const dirLight = new THREE.DirectionalLight(0xffffff, 1.0);
        dirLight.position.set(5, 10, 7);
        dirLight.castShadow = true;
        dirLight.shadow.mapSize.width = 2048;
        dirLight.shadow.mapSize.height = 2048;
        dirLight.shadow.camera.near = 0.5;
        dirLight.shadow.camera.far = 50;
        dirLight.shadow.camera.left = -10;
        dirLight.shadow.camera.right = 10;
        dirLight.shadow.camera.top = 10;
        dirLight.shadow.camera.bottom = -10;
        this.scene.add(dirLight);

        const fillLight = new THREE.DirectionalLight(0x4a90d9, 0.3);
        fillLight.position.set(-5, 3, -5);
        this.scene.add(fillLight);

        const backLight = new THREE.DirectionalLight(0xe94560, 0.2);
        backLight.position.set(0, -5, -10);
        this.scene.add(backLight);

        // Grid
        this.gridHelper = new THREE.GridHelper(20, 20, 0x1a3a6e, 0x0f2a5e);
        this.gridHelper.position.y = -0.01;
        this.scene.add(this.gridHelper);

        // Axes helper
        const axesHelper = new THREE.AxesHelper(3);
        axesHelper.position.set(-9, 0.01, -9);
        this.scene.add(axesHelper);

        // Raycaster for mouse interaction
        this.raycaster = new THREE.Raycaster();
        this.mouse = new THREE.Vector2();

        this.isInitialized = true;
        this.animate();
        this.setupResize();
    }

    animate() {
        requestAnimationFrame(() => this.animate());
        this.controls.update();
        this.renderer.render(this.scene, this.camera);
    }

    setupResize() {
        window.addEventListener('resize', () => {
            const width = this.container.clientWidth;
            const height = this.container.clientHeight;
            this.camera.aspect = width / height;
            this.camera.updateProjectionMatrix();
            this.renderer.setSize(width, height);
        });
    }

    loadModel(data, filename, color) {
        this.clearModel();

        const extension = filename.split('.').pop().toLowerCase();
        let geometry;

        if (extension === 'stl') {
            geometry = this.parseSTL(data);
            // If parsing fails and data is ArrayBuffer, try to convert to string and parse as ASCII
            if (!geometry && data instanceof ArrayBuffer) {
                try {
                    const textDecoder = new TextDecoder('utf-8');
                    const textData = textDecoder.decode(data);
                    geometry = this.parseSTLAscii(textData);
                    console.log('STL parsing failed as binary, trying as ASCII');
                } catch (error) {
                    console.error('Error converting ArrayBuffer to string:', error);
                }
            }
        } else if (extension === 'obj') {
            geometry = this.parseOBJ(data);
        } else if (extension === '3mf') {
            // Simple 3MF parser - extract geometry from XML
            geometry = this.parse3MF(data);
        }

        if (!geometry) {
            // Fallback: create a demo cube
            geometry = new THREE.BoxGeometry(2, 2, 2);
            console.log('Using fallback cube geometry');
        }

        // Center geometry
        geometry.computeBoundingBox();
        const center = new THREE.Vector3();
        geometry.boundingBox.getCenter(center);
        geometry.translate(-center.x, -center.y, -center.z);

        // Apply material with color
        const modelColor = color || this.defaultColor;
        const material = new THREE.MeshStandardMaterial({
            color: modelColor,
            metalness: 0.1,
            roughness: 0.6,
            flatShading: false,
            side: THREE.DoubleSide
        });

        this.model = new THREE.Mesh(geometry, material);
        this.model.castShadow = true;
        this.model.receiveShadow = true;

        // Auto-scale to fit view
        this.autoScale(this.model);

        this.scene.add(this.model);

        // Update stats
        this.updateModelStats(geometry);

        // Hide placeholder
        document.getElementById('viewerPlaceholder').style.display = 'none';
        document.getElementById('modelStats').style.display = 'flex';
    }

    parseSTL(data) {
        // Check if ASCII or Binary STL
        let isBinary = false;
        
        // Check if data is an ArrayBuffer (binary STL)
        if (data instanceof ArrayBuffer) {
            isBinary = true;
        }
        // Check if data is a string (ASCII STL)
        else if (typeof data === 'string') {
            isBinary = !data.trim().startsWith('solid');
        }
        
        if (isBinary) {
            return this.parseSTLBinary(data);
        } else {
            return this.parseSTLAscii(data);
        }
    }

    parseSTLAscii(data) {
        const vertices = [];
        const lines = data.split('\n');
        let currentFace = [];
        
        for (const line of lines) {
            const trimmed = line.trim();
            if (trimmed.startsWith('vertex')) {
                const parts = trimmed.split(/\s+/);
                currentFace.push(
                    parseFloat(parts[1]),
                    parseFloat(parts[2]),
                    parseFloat(parts[3])
                );
            } else if (trimmed.startsWith('endfacet')) {
                for (let i = 0; i < currentFace.length; i += 9) {
                    vertices.push(
                        currentFace[i], currentFace[i + 1], currentFace[i + 2],
                        currentFace[i + 3], currentFace[i + 4], currentFace[i + 5],
                        currentFace[i + 6], currentFace[i + 7], currentFace[i + 8]
                    );
                }
                currentFace = [];
            }
        }

        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
        geometry.computeVertexNormals();
        return geometry;
    }

    parseSTLBinary(data) {
        try {
            const reader = new DataView(data);
            let numTriangles = reader.getUint32(80, true);
            const vertices = [];
            
            // Calculate the expected size of the file
            const expectedSize = 84 + numTriangles * 50;
            if (data.byteLength < expectedSize) {
                console.warn('STL file is too small for the number of triangles specified, will parse as much as possible');
                // Calculate how many triangles we can actually parse
                numTriangles = Math.floor((data.byteLength - 84) / 50);
            }
            
            for (let i = 0; i < numTriangles; i++) {
                const offset = 84 + i * 50;
                for (let j = 0; j < 3; j++) {
                    const vertexOffset = offset + 12 + j * 12;
                    // Check if vertexOffset is within bounds
                    if (vertexOffset + 8 < data.byteLength) {
                        vertices.push(
                            reader.getFloat32(vertexOffset, true),
                            reader.getFloat32(vertexOffset + 4, true),
                            reader.getFloat32(vertexOffset + 8, true)
                        );
                    } else {
                        console.warn('STL file truncated at triangle', i);
                        break;
                    }
                }
            }

            if (vertices.length === 0) {
                console.error('No vertices parsed from STL file');
                return null;
            }

            const geometry = new THREE.BufferGeometry();
            geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
            geometry.computeVertexNormals();
            return geometry;
        } catch (error) {
            console.error('Error parsing binary STL:', error);
            return null;
        }
    }

    parseOBJ(data) {
        const vertices = [];
        const indices = [];
        const vertexLines = [];
        
        const lines = data.split('\n');
        for (const line of lines) {
            const trimmed = line.trim();
            if (trimmed.startsWith('v ')) {
                const parts = trimmed.split(/\s+/);
                vertexLines.push([
                    parseFloat(parts[1]),
                    parseFloat(parts[2]),
                    parseFloat(parts[3])
                ]);
            } else if (trimmed.startsWith('f ')) {
                const parts = trimmed.split(/\s+/);
                const faceIndices = [];
                for (let i = 1; i < parts.length; i++) {
                    const idx = parseInt(parts[i].split('/')[0]) - 1;
                    faceIndices.push(idx);
                }
                // Triangulate
                for (let i = 1; i < faceIndices.length - 1; i++) {
                    indices.push(faceIndices[0], faceIndices[i], faceIndices[i + 1]);
                }
            }
        }

        for (const idx of indices) {
            vertices.push(...vertexLines[idx]);
        }

        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
        geometry.computeVertexNormals();
        return geometry;
    }

    parse3MF(data) {
        // Basic 3MF - look for mesh elements
        const meshMatch = data.match(/<mesh>([\s\S]*?)<\/mesh>/);
        if (!meshMatch) {
            return null;
        }

        const meshContent = meshMatch[1];
        const vertices = [];
        const indices = [];

        const vertexRegex = /<vertex x="([^"]+)" y="([^"]+)" z="([^"]+)"/g;
        let vertexMatch;
        while ((vertexMatch = vertexRegex.exec(meshContent)) !== null) {
            vertices.push(
                parseFloat(vertexMatch[1]),
                parseFloat(vertexMatch[2]),
                parseFloat(vertexMatch[3])
            );
        }

        const triangleRegex = /<triangle v1="(\d+)" v2="(\d+)" v3="(\d+)"/g;
        let triMatch;
        while ((triMatch = triangleRegex.exec(meshContent)) !== null) {
            indices.push(
                parseInt(triMatch[1]),
                parseInt(triMatch[2]),
                parseInt(triMatch[3])
            );
        }

        if (vertices.length === 0 || indices.length === 0) {
            return null;
        }

        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
        geometry.setIndex(indices);
        geometry.computeVertexNormals();
        return geometry;
    }

    autoScale(model) {
        const box = new THREE.Box3().setFromObject(model);
        const size = box.getSize(new THREE.Vector3());
        const maxDim = Math.max(size.x, size.y, size.z);
        
        if (maxDim > 0) {
            const scale = 4.0 / maxDim;
            model.scale.setScalar(scale);
        }

        // Update bounding box display
        this.updateBoundingBox(model);
    }

    updateBoundingBox(model) {
        if (this.boundsBox) {
            this.scene.remove(this.boundsBox);
        }

        const box = new THREE.Box3().setFromObject(model);
        const helper = new THREE.Box3Helper(box, 0xe94560);
        this.scene.add(helper);
        this.boundsBox = helper;
    }

    updateModelStats(geometry) {
        const positionAttr = geometry.getAttribute('position');
        const vertexCount = positionAttr ? positionAttr.count : 0;
        let faceCount = 0;
        
        if (geometry.index) {
            faceCount = geometry.index.count / 3;
        } else if (positionAttr) {
            faceCount = positionAttr.count / 3;
        }

        const box = new THREE.Box3().setFromObject(this.model);
        const size = box.getSize(new THREE.Vector3());
        const boundsStr = `${size.x.toFixed(1)} × ${size.y.toFixed(1)} × ${size.z.toFixed(1)}`;

        document.getElementById('statVertices').textContent = vertexCount.toLocaleString();
        document.getElementById('statFaces').textContent = faceCount.toLocaleString();
        document.getElementById('statBounds').textContent = boundsStr + ' cm';
    }

    setColor(hexColor) {
        if (this.model) {
            this.model.material.color.setStyle(hexColor);
        }
        this.defaultColor = parseInt(hexColor.replace('#', ''), 16);
    }

    resetView() {
        this.camera.position.set(5, 5, 8);
        this.controls.target.set(0, 0, 0);
        this.controls.update();
    }

    toggleWireframe() {
        this.wireframeMode = !this.wireframeMode;
        if (this.model) {
            this.model.material.wireframe = this.wireframeMode;
        }
    }

    clearModel() {
        if (this.model) {
            this.scene.remove(this.model);
            this.model.geometry.dispose();
            this.model.material.dispose();
            this.model = null;
        }
        if (this.boundsBox) {
            this.scene.remove(this.boundsBox);
            this.boundsBox = null;
        }
    }

    hasModel() {
        return this.model !== null;
    }

    getVolumeEstimate() {
        if (!this.model) return 0;
        
        const box = new THREE.Box3().setFromObject(this.model);
        const size = box.getSize(new THREE.Vector3());
        // Rough volume estimate in cm³
        return size.x * size.y * size.z * 50;
    }
}

// Export for global use
export default ThreeViewer;
window.ThreeViewer = ThreeViewer;
