(function() {
    'use strict';
    
    var results = [];
    var resultElement = null;
    
    function log(msg) {
        var timestamp = new Date().toLocaleTimeString();
        var line = '[' + timestamp + '] ' + msg;
        console.log('[VERIFICATION] ' + line);
        results.push(line);
        updateUI();
    }
    
    function updateUI() {
        if (resultElement) {
            resultElement.innerHTML = '<h3 style="color:#ffcc66;margin:0 0 10px 0;font-size:14px;">🔍 实际验证结果 (实时输出)</h3>' +
                '<pre style="margin:0;white-space:pre-wrap;word-wrap:break-word;font-size:10px;line-height:1.4;">' + 
                results.join('\n') + '</pre>';
        }
    }
    
    function getSceneCarCount() {
        var count = 0;
        if (window.simulator && window.simulator.scene) {
            window.simulator.scene.traverse(function(obj) {
                if (obj.userData && obj.userData.isCar) {
                    count++;
                }
            });
        }
        return count;
    }
    
    function getCurrentState() {
        if (!window.simulator) return null;
        var period = window.simulator.currentTimePeriod;
        var data = window.simulator.timePeriodData[period];
        return {
            period: period,
            periodName: data.name,
            expectedCars: data.carCount,
            expectedCongestion: data.congestionIndex,
            arrayLength: window.simulator.cars.length,
            sceneCarCount: getSceneCarCount(),
            isUpdating: window.simulator.isUpdating
        };
    }
    
    function printState(prefix) {
        var state = getCurrentState();
        if (!state) {
            log(prefix + ' ERROR: simulator not available');
            return null;
        }
        log(prefix + ' 时间段: ' + state.periodName + ' (' + state.period + ')');
        log(prefix + ' 预期车辆数: ' + state.expectedCars);
        log(prefix + ' 实际数组长度 (cars.length): ' + state.arrayLength);
        log(prefix + ' 实际场景车辆 (scene.isCar): ' + state.sceneCarCount);
        log(prefix + ' 拥堵指数: ' + state.expectedCongestion);
        log(prefix + ' isUpdating: ' + state.isUpdating);
        
        var match = (state.arrayLength === state.expectedCars) && (state.sceneCarCount === state.expectedCars);
        if (match) {
            log(prefix + ' ✅ 验证通过');
        } else {
            log(prefix + ' ❌ 验证失败');
        }
        return state;
    }
    
    function verifyTimePeriod(periodName, periodKey, expectedCount) {
        return new Promise(function(resolve) {
            log('');
            log('========================================');
            log('验证时间段: ' + periodName);
            log('========================================');
            
            log('调用: simulator.updateTrafficForTimePeriod("' + periodKey + '")');
            window.simulator.updateTrafficForTimePeriod(periodKey);
            
            setTimeout(function() {
                var state = printState('  ');
                resolve(state);
            }, 300);
        });
    }
    
    function testRapidSwitching() {
        return new Promise(function(resolve) {
            log('');
            log('========================================');
            log('测试: 连续快速切换');
            log('========================================');
            
            log('快速连续调用 3 次:');
            log('  1. updateTrafficForTimePeriod("evening")');
            log('  2. updateTrafficForTimePeriod("noon")');
            log('  3. updateTrafficForTimePeriod("night")');
            
            window.simulator.updateTrafficForTimePeriod('evening');
            window.simulator.updateTrafficForTimePeriod('noon');
            window.simulator.updateTrafficForTimePeriod('night');
            
            log('');
            log('等待第一个切换完成...');
            
            setTimeout(function() {
                log('');
                log('--- 快速切换后的状态 ---');
                var state = printState('  ');
                
                log('');
                log('--- 残留检查 ---');
                var sceneCount = getSceneCarCount();
                var arrayCount = window.simulator.cars.length;
                var expected = window.simulator.timePeriodData[window.simulator.currentTimePeriod].carCount;
                
                log('  场景中车辆数: ' + sceneCount);
                log('  数组中车辆数: ' + arrayCount);
                log('  预期车辆数: ' + expected);
                
                if (sceneCount === expected && arrayCount === expected) {
                    log('  ✅ 无残留，数据正确');
                } else {
                    log('  ❌ 存在残留或数据不一致');
                }
                
                resolve(state);
            }, 800);
        });
    }
    
    function runFullVerification() {
        log('');
        log('============================================');
        log('🚀 开始实际验证');
        log('============================================');
        
        log('');
        log('--- 初始状态 ---');
        printState('  ');
        
        verifyTimePeriod('早高峰 (MORNING)', 'morning', 200)
            .then(function() {
                return verifyTimePeriod('午间 (NOON)', 'noon', 120);
            })
            .then(function() {
                return verifyTimePeriod('晚高峰 (EVENING)', 'evening', 250);
            })
            .then(function() {
                return verifyTimePeriod('夜间 (NIGHT)', 'night', 50);
            })
            .then(function() {
                return testRapidSwitching();
            })
            .then(function() {
                log('');
                log('============================================');
                log('✅ 实际验证完成');
                log('============================================');
                log('');
                log('📋 验证摘要:');
                log('   每个时间段都验证了:');
                log('   - 预期车辆数 vs cars.length');
                log('   - 预期车辆数 vs scene.userData.isCar 数量');
                log('   - 拥堵指数');
                log('   - 快速切换无残留');
            });
    }
    
    function init() {
        resultElement = document.getElementById('verification-results');
        if (!resultElement) {
            resultElement = document.createElement('div');
            resultElement.id = 'verification-results';
            resultElement.style.cssText = 'position:absolute;top:20px;right:20px;background:rgba(20,10,10,0.95);border:2px solid rgba(255,200,100,0.5);border-radius:8px;padding:15px;width:400px;max-height:600px;overflow-y:auto;font-family:"Courier New",monospace;font-size:11px;color:#fff;z-index:9999;';
            document.body.appendChild(resultElement);
        }
        
        log('验证脚本已加载');
        log('等待 simulator 初始化...');
        
        var checkCount = 0;
        var checkInterval = setInterval(function() {
            checkCount++;
            if (window.simulator) {
                clearInterval(checkInterval);
                log('simulator 已就绪，等待 1 秒后开始验证...');
                setTimeout(runFullVerification, 1000);
            } else if (checkCount > 30) {
                clearInterval(checkInterval);
                log('ERROR: 等待超时，simulator 未初始化');
            }
        }, 200);
    }
    
    if (document.readyState === 'complete' || document.readyState === 'interactive') {
        setTimeout(init, 100);
    } else {
        document.addEventListener('DOMContentLoaded', init);
    }
    
    window.runVerificationManually = function() {
        if (window.simulator) {
            results = [];
            runFullVerification();
        } else {
            console.error('simulator not ready');
        }
    };
    
})();
